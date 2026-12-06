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
} from "lucide-react";
import {
  formatCategoryLabel,
  formatRecoveryTitle,
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  RECOVERY_STAGES,
  resolveRecordProvenance,
  SERVICE_CATEGORIES,
  type RecoveryStageKey,
} from "./types";

interface CareRecoveryViewProps {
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
}

export function CareRecoveryView({
  serviceRecords,
  checklistItems,
  nextNeeds,
  onToggleChecklist,
  onCreateRecoveryIssue,
  onUpdateRecoveryItem,
  onCreatePlan,
  onCompletePlan,
  preselectedServiceId,
}: CareRecoveryViewProps) {
  const careTasks = checklistItems.filter((c) => !isRecoveryChecklistItem(c));
  const recoveryItems = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem);

  const warrantyRecords = serviceRecords.filter(
    (r) => r.warrantyTerms || r.warrantyExpiresAt
  );

  // Issue creation form
  const [showIssueForm, setShowIssueForm] = useState(Boolean(preselectedServiceId));
  const [selectedServiceId, setSelectedServiceId] = useState(
    preselectedServiceId ?? serviceRecords[0]?.id ?? ""
  );
  const [issueType, setIssueType] = useState("Recurring Fault / Leak");
  const [issueSummary, setIssueSummary] = useState("");
  const [supportingNote, setSupportingNote] = useState("");
  const [submittingIssue, setSubmittingIssue] = useState(false);

  // Follow-up update state
  const [editingRecoveryId, setEditingRecoveryId] = useState<string | null>(null);
  const [followUpStage, setFollowUpStage] =
    useState<RecoveryStageKey>("AWAITING_ACTION");
  const [followUpNote, setFollowUpNote] = useState("");

  // Next-Need Planner form
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planCategory, setPlanCategory] = useState("AC_APPLIANCE");
  const [planTitle, setPlanTitle] = useState("");
  const [planDate, setPlanDate] = useState("");
  const [planNote, setPlanNote] = useState("");
  const [savingPlan, setSavingPlan] = useState(false);

  React.useEffect(() => {
    if (preselectedServiceId) {
      setSelectedServiceId(preselectedServiceId);
      setShowIssueForm(true);
    }
  }, [preselectedServiceId]);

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
        setShowIssueForm(false);
        setIssueSummary("");
        setSupportingNote("");
      }
    } finally {
      setSubmittingIssue(false);
    }
  }

  async function handleSaveFollowUp(item: ReturnType<typeof parseRecoveryChecklistItem>) {
    const updatedSummary = followUpNote.trim()
      ? `${item.summary} — Update: ${followUpNote.trim()}`
      : item.summary;
    await onUpdateRecoveryItem(item.id, {
      title: formatRecoveryTitle(followUpStage, item.issueType, updatedSummary),
      isCompleted: followUpStage === "RESOLVED",
    });
    setEditingRecoveryId(null);
    setFollowUpNote("");
  }

  async function handlePlanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!planTitle.trim() || !planDate || savingPlan) return;
    setSavingPlan(true);
    try {
      const ok = await onCreatePlan({
        category: planCategory,
        title: planTitle.trim(),
        plannedDate: planDate,
        reminderNote: planNote.trim() || undefined,
      });
      if (ok) {
        setShowPlanForm(false);
        setPlanTitle("");
        setPlanDate("");
        setPlanNote("");
      }
    } finally {
      setSavingPlan(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Care &amp; Recovery
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Post-service verification checklists, 5-stage issue recovery tracking, warranty notes, and upcoming care schedules.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowIssueForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Report Post-Service Issue
        </button>
      </div>

      {/* Create Issue Drawer/Card */}
      {showIssueForm && (
        <form
          onSubmit={handleIssueSubmit}
          className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Log a Post-Service Recovery Issue
              </h2>
              <p className="text-[11px] text-amber-900">
                Prototype household tracker — does not create a live Urban Company support ticket or dispatch a technician.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIssueForm(false)}
              aria-label="Close issue form"
              className="text-slate-500 hover:text-slate-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Related Service Record
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-amber-300 rounded-xl bg-white"
              >
                {serviceRecords.length === 0 ? (
                  <option value="">General household issue (no service saved)</option>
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
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Issue Type
              </label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-amber-300 rounded-xl bg-white"
              >
                <option value="Recurring Fault / Leak">Recurring Fault / Leak</option>
                <option value="Incomplete Work">Incomplete Work</option>
                <option value="Pricing / Add-on Dispute">Pricing / Add-on Dispute</option>
                <option value="Conduct / Cleanup">Conduct / Cleanup</option>
              </select>
            </div>
          </div>

          <textarea
            required
            rows={2}
            value={issueSummary}
            onChange={(e) => setIssueSummary(e.target.value)}
            placeholder="Describe what happened after the visit..."
            className="w-full px-3 py-2 text-xs border border-amber-300 rounded-xl bg-white"
          />

          <input
            type="text"
            value={supportingNote}
            onChange={(e) => setSupportingNote(e.target.value)}
            placeholder="Reference / supporting note (e.g., invoice ID or photo note, optional)"
            className="w-full px-3 py-2 text-xs border border-amber-300 rounded-xl bg-white"
          />

          <button
            type="submit"
            disabled={submittingIssue}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
          >
            {submittingIssue ? "Saving Issue..." : "Save Recovery Issue"}
          </button>
        </form>
      )}

      {/* Main 2-column grid: Recovery Tracker + Care Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recovery Tracker */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Post-Service Recovery Tracker ({recoveryItems.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                5-stage personal tracking: Reported → Details → Awaiting Action → Follow-up → Resolved.
              </p>
            </div>
          </div>

          {recoveryItems.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No post-service recovery issues logged for this household.
            </p>
          ) : (
            <div className="space-y-3">
              {recoveryItems.map((item) => {
                const activeIdx = RECOVERY_STAGES.findIndex(
                  (s) => s.key === item.stage
                );
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                            {item.issueType}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                            {item.contentOrigin}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-900 mt-1">
                          {item.summary}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          item.isCompleted
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {item.isCompleted ? "RESOLVED" : item.stage.replace(/_/g, " ")}
                      </span>
                    </div>

                    {/* 5-step progress indicator */}
                    <div className="grid grid-cols-5 gap-1">
                      {RECOVERY_STAGES.map((st, idx) => (
                        <div
                          key={st.key}
                          title={st.label}
                          className={`h-1.5 rounded-full ${
                            idx <= activeIdx
                              ? item.isCompleted
                                ? "bg-emerald-600"
                                : "bg-purple-600"
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>

                    {editingRecoveryId === item.id ? (
                      <div className="pt-2 space-y-2 border-t border-slate-200">
                        <select
                          value={followUpStage}
                          onChange={(e) =>
                            setFollowUpStage(e.target.value as RecoveryStageKey)
                          }
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          {RECOVERY_STAGES.map((st) => (
                            <option key={st.key} value={st.key}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={followUpNote}
                          onChange={(e) => setFollowUpNote(e.target.value)}
                          placeholder="Add follow-up update (optional)"
                          className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveFollowUp(item)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-950 text-white"
                          >
                            Save Update
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRecoveryId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-3 pt-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRecoveryId(item.id);
                            setFollowUpStage(item.stage);
                            setFollowUpNote("");
                          }}
                          className="font-semibold text-purple-700 hover:underline"
                        >
                          Update status / add follow-up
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
                            className="font-semibold text-emerald-700 hover:underline"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Care Checklist */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Post-Service Care Checklist ({careTasks.length})
            </h2>
            <p className="text-[11px] text-slate-500">
              Actionable verification steps linked to your saved service records.
            </p>
          </div>

          {careTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Add a service record to generate post-service care tasks.
            </p>
          ) : (
            <div className="space-y-2">
              {careTasks.map((task) => {
                const linkedService = serviceRecords.find(
                  (r) => r.id === task.serviceRecordId
                );
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() =>
                      void onToggleChecklist(task.id, !task.isCompleted)
                    }
                    className="w-full text-left flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    {task.isCompleted ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div
                        className={`text-xs font-medium ${
                          task.isCompleted
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {linkedService
                          ? `${linkedService.title} • `
                          : ""}
                        {resolveRecordProvenance(task)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Warranty Notes + Contextual Next-Need Maintenance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Warranty Notes */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Saved Warranty Information ({warrantyRecords.length})
            </h2>
          </div>
          <p className="text-[11px] text-slate-500">
            Actual warranty eligibility and coverage depend on the service provider and booking agreement.
          </p>
          {warrantyRecords.length === 0 ? (
            <p className="text-xs text-slate-500">
              No warranty notes saved yet. Add warranty details on any service record.
            </p>
          ) : (
            <div className="space-y-2.5">
              {warrantyRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-xs space-y-1"
                >
                  <div className="font-semibold text-slate-900">{rec.title}</div>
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

        {/* Contextual Next-Need Maintenance */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-purple-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Maintenance Reminders ({nextNeeds.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPlanForm((v) => !v)}
              className="text-xs font-semibold text-purple-700 hover:underline"
            >
              {showPlanForm ? "Close" : "+ Add Reminder"}
            </button>
          </div>

          {showPlanForm && (
            <form
              onSubmit={handlePlanSubmit}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={planCategory}
                  onChange={(e) => setPlanCategory(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  required
                  value={planDate}
                  onChange={(e) => setPlanDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <input
                type="text"
                required
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="Reminder title (e.g., Pre-summer AC filter wash)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="text"
                value={planNote}
                onChange={(e) => setPlanNote(e.target.value)}
                placeholder="Note (optional)"
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <button
                type="submit"
                disabled={savingPlan}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-neutral-950 text-white"
              >
                {savingPlan ? "Saving..." : "Save Reminder"}
              </button>
            </form>
          )}

          {nextNeeds.length === 0 ? (
            <p className="text-xs text-slate-500">
              No customer-scheduled maintenance reminders yet.
            </p>
          ) : (
            <div className="space-y-2">
              {nextNeeds.map((plan) => (
                <div
                  key={plan.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-slate-900">{plan.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {formatCategoryLabel(plan.category)} •{" "}
                      {String(plan.plannedDate).slice(0, 10)} • {plan.status}
                    </div>
                  </div>
                  {plan.status !== "COMPLETED" && (
                    <button
                      type="button"
                      onClick={() => void onCompletePlan(plan.id)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0"
                    >
                      Complete
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
