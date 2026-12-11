"use client";

import React, { useState } from "react";
import {
  CheckSquare,
  Square,
  ShieldAlert,
  ShieldCheck,
  CalendarClock,
  Plus,
  X,
  CheckCircle2,
} from "lucide-react";
import {
  formatCategoryLabel,
  formatRecoveryTitle,
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  RECOVERY_STAGES,
  SERVICE_CATEGORIES,
  type ParsedRecoveryItem,
  type RecoveryStageKey,
} from "./types";
import type { WalkthroughActionEvent } from "./GuidedWalkthrough";

interface CareRecoveryViewProps {
  mode?: "all" | "care" | "issues";
  serviceRecords: any[];
  checklistItems: any[];
  nextNeeds: any[];
  onToggleChecklist: (id: string, isCompleted: boolean) => Promise<void>;
  onCreateRecoveryIssue: (payload: {
    serviceRecordId: string;
    category: string;
    title: string;
  }) => Promise<boolean>;
  onUpdateRecoveryItem: (
    id: string,
    payload: { title?: string; isCompleted?: boolean }
  ) => Promise<void>;
  onCreatePlan: (payload: {
    category: string;
    title: string;
    plannedDate: string;
    reminderNote?: string;
  }) => Promise<boolean>;
  onCompletePlan: (id: string) => Promise<void>;
  preselectedServiceId?: string | null;
  activeTourTarget?: string | null;
  onTourAction?: (event: WalkthroughActionEvent) => void;
}

const SHORT_STAGE_LABELS: Record<RecoveryStageKey, string> = {
  ISSUE_REPORTED: "Reported",
  DETAILS_RECORDED: "Details",
  AWAITING_ACTION: "Action",
  FOLLOW_UP_REQUIRED: "Follow-up",
  RESOLVED: "Resolved",
};

const STAGE_DESCRIPTIONS: Record<RecoveryStageKey, string> = {
  ISSUE_REPORTED:
    "Issue logged locally. Next: add specific symptoms or affected room/appliance details.",
  DETAILS_RECORDED:
    "Details saved. Next: record what action or follow-up you expect to take.",
  AWAITING_ACTION:
    "Waiting on next step. Update this status once a technician visit, callback, or check happens.",
  FOLLOW_UP_REQUIRED:
    "Follow-up needed. Log whether the fix held or what still needs attention.",
  RESOLVED: "Marked resolved in your household tracker.",
};

export function CareRecoveryView({
  mode = "all",
  serviceRecords,
  checklistItems,
  nextNeeds,
  onToggleChecklist,
  onCreateRecoveryIssue,
  onUpdateRecoveryItem,
  onCreatePlan,
  onCompletePlan,
  preselectedServiceId,
  activeTourTarget,
  onTourAction,
}: CareRecoveryViewProps) {
  const showIssues = mode === "all" || mode === "issues";
  const showCare = mode === "all" || mode === "care";
  const careTasks = checklistItems.filter((c) => !isRecoveryChecklistItem(c));
  const recoveryItems = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem);

  const warrantyRecords = serviceRecords.filter(
    (r) => r.warrantyTerms || r.warrantyExpiresAt
  );

  // Bottom sheet: Create recovery issue
  const [showIssueSheet, setShowIssueSheet] = useState(
    Boolean(preselectedServiceId)
  );
  const [selectedServiceId, setSelectedServiceId] = useState(
    preselectedServiceId ?? serviceRecords[0]?.id ?? ""
  );
  const [issueType, setIssueType] = useState("Recurring Fault / Leak");
  const [issueSummary, setIssueSummary] = useState("");
  const [supportingNote, setSupportingNote] = useState("");
  const [submittingIssue, setSubmittingIssue] = useState(false);

  // Bottom sheet: Follow-up update
  const [editingRecoveryItem, setEditingRecoveryItem] =
    useState<ParsedRecoveryItem | null>(null);
  const [followUpStage, setFollowUpStage] =
    useState<RecoveryStageKey>("AWAITING_ACTION");
  const [followUpNote, setFollowUpNote] = useState("");
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  // Bottom sheet: Maintenance reminder
  const [showPlanSheet, setShowPlanSheet] = useState(false);
  const [planCategory, setPlanCategory] = useState("AC_APPLIANCE");
  const [planTitle, setPlanTitle] = useState("");
  const [planDate, setPlanDate] = useState("");
  const [planNote, setPlanNote] = useState("");
  const [savingPlan, setSavingPlan] = useState(false);
  const [planFormError, setPlanFormError] = useState<string | null>(null);

  // Expanded issue detail & checklist pending lock
  const [expandedIssueIds, setExpandedIssueIds] = useState<
    Record<string, boolean>
  >({});
  const [pendingChecklistIds, setPendingChecklistIds] = useState<
    Record<string, boolean>
  >({});

  React.useEffect(() => {
    if (preselectedServiceId) {
      setSelectedServiceId(preselectedServiceId);
      setShowIssueSheet(true);
    }
  }, [preselectedServiceId]);

  React.useEffect(() => {
    const anyModalOpen =
      showIssueSheet || Boolean(editingRecoveryItem) || showPlanSheet;
    if (!anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowIssueSheet(false);
        setEditingRecoveryItem(null);
        setShowPlanSheet(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showIssueSheet, editingRecoveryItem, showPlanSheet]);

  async function handleIssueSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!issueSummary.trim() || submittingIssue) return;
    setSubmittingIssue(true);
    try {
      const target = serviceRecords.find((r) => r.id === selectedServiceId);
      const fullSummary = [
        target ? `${target.title}:` : "",
        issueSummary.trim(),
        supportingNote.trim() ? `Ref ${supportingNote.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" ");

      const ok = await onCreateRecoveryIssue({
        serviceRecordId: selectedServiceId,
        category: target?.category ?? "OTHER_OR_UNSPECIFIED",
        title: formatRecoveryTitle("ISSUE_REPORTED", issueType, fullSummary),
      });
      if (ok) {
        setShowIssueSheet(false);
        setIssueSummary("");
        setSupportingNote("");
      }
    } finally {
      setSubmittingIssue(false);
    }
  }

  async function handleSaveFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRecoveryItem || savingFollowUp) return;
    setSavingFollowUp(true);
    try {
      const updatedSummary = followUpNote.trim()
        ? `${editingRecoveryItem.summary} — Update: ${followUpNote.trim()}`
        : editingRecoveryItem.summary;
      await onUpdateRecoveryItem(editingRecoveryItem.id, {
        title: formatRecoveryTitle(
          followUpStage,
          editingRecoveryItem.issueType,
          updatedSummary
        ),
        isCompleted: followUpStage === "RESOLVED",
      });
      setEditingRecoveryItem(null);
      setFollowUpNote("");
    } finally {
      setSavingFollowUp(false);
    }
  }

  async function handlePlanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (savingPlan) return;
    if (!planTitle.trim() || !planDate) {
      setPlanFormError("Please enter both a reminder title and a target date.");
      return;
    }
    setPlanFormError(null);
    setSavingPlan(true);
    try {
      const ok = await onCreatePlan({
        category: planCategory,
        title: planTitle.trim(),
        plannedDate: planDate,
        reminderNote: planNote.trim() || undefined,
      });
      if (ok) {
        setShowPlanSheet(false);
        setPlanTitle("");
        setPlanDate("");
        setPlanNote("");
      }
    } finally {
      setSavingPlan(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Issue Resolution Section */}
      {showIssues && (
        <section
          data-tour-target="issue-tracker"
          className={`space-y-3 rounded-2xl transition-all ${
            activeTourTarget === "issue-tracker"
              ? "ring-2 ring-purple-600 ring-offset-2 p-2 -m-2"
              : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Issue Resolution ({recoveryItems.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                5-stage post-service recovery tracker
              </p>
            </div>
            <button
              type="button"
              data-tour-target="issue-report-btn"
              onClick={() => {
                setShowIssueSheet(true);
                onTourAction?.("open_or_submit_issue");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 shrink-0 min-h-[40px] ${
                activeTourTarget === "issue-report-btn"
                  ? "ring-2 ring-purple-600 ring-offset-2"
                  : ""
              }`}
            >
              <Plus className="w-4 h-4" />
              Report Issue
            </button>
          </div>

          {recoveryItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-500">
              No post-service recovery issues logged for this household.
            </div>
          ) : (
            <div className="space-y-3">
              {recoveryItems.map((item) => {
                const activeIdx = RECOVERY_STAGES.findIndex(
                  (s) => s.key === item.stage
                );
                const isExpanded = Boolean(expandedIssueIds[item.id]);
                const linkedService = serviceRecords.find(
                  (r) => r.id === item.serviceRecordId
                );
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => {
                        setExpandedIssueIds((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }));
                        onTourAction?.("inspect_issue_card");
                      }}
                      className="w-full text-left space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          {item.issueType}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            item.isCompleted
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-purple-100 text-purple-800"
                          }`}
                        >
                          {item.isCompleted
                            ? "Resolved"
                            : SHORT_STAGE_LABELS[item.stage]}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-slate-900 leading-relaxed">
                        {item.summary}
                      </p>
                      <div className="text-[11px] font-semibold text-purple-700">
                        {isExpanded
                          ? "Hide stage details ▲"
                          : "Tap for stage guidance & details ▼"}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                        <div className="font-semibold text-slate-900">
                          Current Stage ({activeIdx + 1}/5 —{" "}
                          {SHORT_STAGE_LABELS[item.stage]})
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {STAGE_DESCRIPTIONS[item.stage]}
                        </p>
                        {linkedService && (
                          <div className="text-slate-600">
                            Linked service: <strong>{linkedService.title}</strong>{" "}
                            ({String(linkedService.serviceDate).slice(0, 10)})
                          </div>
                        )}
                        <div className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[10px]">
                          Local tracker only: stages and follow-up notes are saved for your household and do not connect to live Urban Company support or dispatch.
                        </div>
                      </div>
                    )}

                  {/* Visually Clear 5-Step Progress Timeline */}
                  <div
                    data-tour-target="issue-stages"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTourAction?.("inspect_issue_stages");
                    }}
                    className={`pt-1 rounded-xl transition-all cursor-pointer ${
                      activeTourTarget === "issue-stages"
                        ? "ring-2 ring-purple-600 p-2 bg-purple-50/40"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      {RECOVERY_STAGES.map((st, idx) => {
                        const reached = idx <= activeIdx;
                        const isCurrent = idx === activeIdx && !item.isCompleted;
                        return (
                          <div
                            key={st.key}
                            className="flex-1 flex flex-col items-center gap-1 min-w-0"
                          >
                            <div className="w-full flex items-center">
                              <div
                                className={`h-1.5 flex-1 rounded-full ${
                                  reached
                                    ? item.isCompleted
                                      ? "bg-emerald-500"
                                      : "bg-purple-600"
                                    : "bg-slate-200"
                                }`}
                              />
                            </div>
                            <span
                              className={`text-[9px] truncate max-w-full ${
                                isCurrent
                                  ? "font-bold text-purple-700"
                                  : reached
                                    ? item.isCompleted
                                      ? "font-semibold text-emerald-700"
                                      : "font-medium text-slate-700"
                                    : "text-slate-400"
                              }`}
                            >
                              {SHORT_STAGE_LABELS[st.key]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRecoveryItem(item);
                        setFollowUpStage(item.stage);
                        setFollowUpNote("");
                      }}
                      className="py-1 font-semibold text-purple-700"
                    >
                      Add follow-up update
                    </button>
                    {!item.isCompleted && (
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateRecoveryItem(item.id, {
                            title: formatRecoveryTitle(
                              "RESOLVED",
                              item.issueType,
                              item.summary
                            ),
                            isCompleted: true,
                          })
                        }
                        className="inline-flex items-center gap-1 py-1 font-semibold text-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* Care & Maintenance Sections */}
      {showCare && (
        <>
          {/* Post-Service Care Checklist */}
          <section
            data-tour-target="care-checklist-section"
            onClick={() => onTourAction?.("inspect_care_checklist")}
            className={`space-y-3 rounded-2xl transition-all ${
              activeTourTarget === "care-checklist-section"
                ? "ring-2 ring-purple-600 ring-offset-2 p-2 -m-2"
                : ""
            }`}
          >
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Care Checklist ({careTasks.length})
          </h2>
          <p className="text-[11px] text-slate-500">
            Tap a card to mark verification steps complete
          </p>
        </div>

        {careTasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-500">
            Add a service record to generate post-service care tasks.
          </div>
        ) : (
          <div className="space-y-2">
            {careTasks.map((task) => {
              const linkedService = serviceRecords.find(
                (r) => r.id === task.serviceRecordId
              );
              const isPending = Boolean(pendingChecklistIds[task.id]);
              return (
                <button
                  key={task.id}
                  type="button"
                  role="checkbox"
                  aria-checked={Boolean(task.isCompleted)}
                  aria-label={`${task.title}${task.isCompleted ? " (completed)" : ""}`}
                  disabled={isPending}
                  onClick={async (e) => {
                    e.stopPropagation();
                    if (isPending) return;
                    setPendingChecklistIds((prev) => ({
                      ...prev,
                      [task.id]: true,
                    }));
                    onTourAction?.("toggle_care_task");
                    try {
                      await onToggleChecklist(task.id, !task.isCompleted);
                    } finally {
                      setPendingChecklistIds((prev) => ({
                        ...prev,
                        [task.id]: false,
                      }));
                    }
                  }}
                  className="w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 transition-colors min-h-[52px] shadow-2xs"
                >
                  {task.isCompleted ? (
                    <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div
                      className={`text-xs font-semibold leading-snug ${
                        task.isCompleted
                          ? "line-through text-slate-400"
                          : "text-slate-900"
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {linkedService
                        ? linkedService.title
                        : formatCategoryLabel(task.category)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Maintenance Reminders */}
      <section
        data-tour-target="care-reminder-section"
        onClick={() => onTourAction?.("interact_care_reminder")}
        className={`space-y-2.5 rounded-2xl transition-all ${
          activeTourTarget === "care-reminder-section"
            ? "ring-2 ring-purple-600 ring-offset-2 p-2 -m-2"
            : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-purple-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Maintenance Reminders ({nextNeeds.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowPlanSheet(true);
              onTourAction?.("interact_care_reminder");
            }}
            className="text-xs font-semibold text-purple-700 py-1 px-2 rounded-lg hover:bg-purple-50"
          >
            + Add Reminder
          </button>
        </div>

        {nextNeeds.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-500">
            No customer-scheduled maintenance reminders yet.
          </div>
        ) : (
          <div className="space-y-2">
            {nextNeeds.map((plan) => (
              <div
                key={plan.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 bg-white shadow-2xs text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="font-semibold text-slate-900 truncate">
                    {plan.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {formatCategoryLabel(plan.category)} •{" "}
                    {String(plan.plannedDate).slice(0, 10)} • {plan.status}
                  </div>
                  {plan.reminderNote && (
                    <div className="text-[11px] text-slate-500 truncate">
                      {plan.reminderNote}
                    </div>
                  )}
                </div>
                {plan.status !== "COMPLETED" && (
                  <button
                    type="button"
                    onClick={() => void onCompletePlan(plan.id)}
                    className="px-3 py-2 rounded-xl text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0 min-h-[36px]"
                  >
                    Complete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Warranty Notes */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-purple-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Saved Warranty Notes ({warrantyRecords.length})
          </h2>
        </div>
        {warrantyRecords.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-500">
            No warranty notes saved yet. Add warranty details on any service record.
          </div>
        ) : (
          <div className="space-y-2">
            {warrantyRecords.map((rec) => (
              <div
                key={rec.id}
                className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs space-y-1"
              >
                <div className="font-bold text-slate-900">{rec.title}</div>
                {rec.warrantyTerms && (
                  <p className="text-slate-700">{rec.warrantyTerms}</p>
                )}
                {rec.warrantyExpiresAt && (
                  <div className="text-[11px] text-amber-900 font-medium">
                    Saved expiry note: {String(rec.warrantyExpiresAt).slice(0, 10)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}

      {/* Bottom Sheet: Report Post-Service Issue */}
      {showIssueSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Log a Post-Service Recovery Issue"
          className="absolute inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIssueSheet(false);
          }}
        >
          <form
            onSubmit={handleIssueSubmit}
            className="bg-white w-full rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col max-h-[88%]"
          >
            <div className="shrink-0 px-5 pt-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Report Post-Service Issue
                  </h2>
                  <p className="text-[11px] text-amber-800">
                    Household issue tracker — not connected to live UC support or dispatch.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIssueSheet(false)}
                  aria-label="Close issue form"
                  className="p-2 -mr-1 rounded-full text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
              <div>
                <label
                  htmlFor="issue-form-service"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Related Service Record
                </label>
                <select
                  id="issue-form-service"
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                >
                  {serviceRecords.length === 0 ? (
                    <option value="">General household issue</option>
                  ) : (
                    serviceRecords.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({String(r.serviceDate).slice(0, 10)})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="issue-form-type"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Issue Type
                </label>
                <select
                  id="issue-form-type"
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                >
                  <option value="Recurring Fault / Leak">
                    Recurring Fault / Leak
                  </option>
                  <option value="Incomplete Work">Incomplete Work</option>
                  <option value="Pricing / Add-on Dispute">
                    Pricing / Add-on Dispute
                  </option>
                  <option value="Conduct / Cleanup">Conduct / Cleanup</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="issue-form-summary"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  What happened? *
                </label>
                <textarea
                  id="issue-form-summary"
                  required
                  rows={3}
                  value={issueSummary}
                  onChange={(e) => setIssueSummary(e.target.value)}
                  placeholder="Describe what happened after the visit..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>

              <div>
                <label
                  htmlFor="issue-form-note"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Supporting Note (optional)
                </label>
                <input
                  id="issue-form-note"
                  type="text"
                  value={supportingNote}
                  onChange={(e) => setSupportingNote(e.target.value)}
                  placeholder="Invoice ID or photo note"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowIssueSheet(false)}
                className="flex-1 py-3 rounded-2xl text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingIssue}
                className="flex-[2] py-3 rounded-2xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
              >
                {submittingIssue ? "Saving Issue..." : "Save Recovery Issue"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bottom Sheet: Update Recovery Status / Follow-up */}
      {editingRecoveryItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Update Recovery Follow-up"
          className="absolute inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingRecoveryItem(null);
          }}
        >
          <form
            onSubmit={handleSaveFollowUp}
            className="bg-white w-full rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col max-h-[85%]"
          >
            <div className="shrink-0 px-5 pt-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Update Recovery Status
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingRecoveryItem(null)}
                  aria-label="Close follow-up sheet"
                  className="p-2 -mr-1 rounded-full text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                {editingRecoveryItem.summary}
              </div>

              <div>
                <label
                  htmlFor="followup-form-stage"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Recovery Stage
                </label>
                <select
                  id="followup-form-stage"
                  value={followUpStage}
                  onChange={(e) =>
                    setFollowUpStage(e.target.value as RecoveryStageKey)
                  }
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                >
                  {RECOVERY_STAGES.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="followup-form-note"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Follow-up Note (optional)
                </label>
                <textarea
                  id="followup-form-note"
                  rows={2}
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  placeholder="Add technician callback or resolution details..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 flex gap-2.5">
              <button
                type="button"
                onClick={() => setEditingRecoveryItem(null)}
                className="flex-1 py-3 rounded-2xl text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingFollowUp}
                className="flex-[2] py-3 rounded-2xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
              >
                {savingFollowUp ? "Saving..." : "Save Update"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bottom Sheet: Add Maintenance Reminder */}
      {showPlanSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Maintenance Reminder"
          className="absolute inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPlanSheet(false);
          }}
        >
          <form
            onSubmit={handlePlanSubmit}
            className="bg-white w-full rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col max-h-[85%]"
          >
            <div className="shrink-0 px-5 pt-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Add Care Reminder
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPlanSheet(false)}
                  aria-label="Close reminder form"
                  className="p-2 -mr-1 rounded-full text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
              {planFormError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800"
                >
                  {planFormError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="care-plan-category"
                    className="block text-[11px] font-semibold text-slate-700 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="care-plan-category"
                    value={planCategory}
                    onChange={(e) => setPlanCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="care-plan-date"
                    className="block text-[11px] font-semibold text-slate-700 mb-1"
                  >
                    Target Date *
                  </label>
                  <input
                    id="care-plan-date"
                    type="date"
                    required
                    value={planDate}
                    onChange={(e) => {
                      setPlanDate(e.target.value);
                      setPlanFormError(null);
                    }}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl bg-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="care-plan-title"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Reminder Title *
                </label>
                <input
                  id="care-plan-title"
                  type="text"
                  required
                  value={planTitle}
                  onChange={(e) => {
                    setPlanTitle(e.target.value);
                    setPlanFormError(null);
                  }}
                  placeholder="e.g., Pre-summer AC filter wash"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>

              <div>
                <label
                  htmlFor="care-plan-note"
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Note (optional)
                </label>
                <input
                  id="care-plan-note"
                  type="text"
                  value={planNote}
                  onChange={(e) => setPlanNote(e.target.value)}
                  placeholder="Check outdoor drain pipe"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl"
                />
              </div>
            </div>

            <div className="shrink-0 px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-slate-100 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowPlanSheet(false)}
                className="flex-1 py-3 rounded-2xl text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPlan}
                className="flex-[2] py-3 rounded-2xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
              >
                {savingPlan ? "Saving..." : "Save Reminder"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
