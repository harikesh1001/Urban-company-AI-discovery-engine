"use client";

import React from "react";
import { Wrench, CalendarClock, ShieldAlert } from "lucide-react";
import { MyServicesView } from "./MyServicesView";
import { CareRecoveryView } from "./CareRecoveryView";
import {
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  type MyHomeSection,
} from "./types";
import type { WalkthroughActionEvent } from "./GuidedWalkthrough";

interface MyHomeViewProps {
  activeSection: MyHomeSection;
  onSelectSection: (sec: MyHomeSection) => void;
  serviceRecords: any[];
  checklistItems: any[];
  nextNeeds: any[];
  onSaveService: (payload: {
    id?: string;
    category: string;
    title: string;
    serviceDate: string;
    providerOrBrand?: string;
    description: string;
    customerNotes?: string;
    warrantyTerms?: string;
    warrantyExpiresAt?: string;
  }) => Promise<boolean>;
  onDeleteService: (id: string) => Promise<void>;
  onReportIssue: (record: any) => void;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  editingRecord: any | null;
  setEditingRecord: (rec: any | null) => void;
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

export function MyHomeView({
  activeSection,
  onSelectSection,
  serviceRecords,
  checklistItems,
  nextNeeds,
  onSaveService,
  onDeleteService,
  onReportIssue,
  modalOpen,
  setModalOpen,
  editingRecord,
  setEditingRecord,
  onToggleChecklist,
  onCreateRecoveryIssue,
  onUpdateRecoveryItem,
  onCreatePlan,
  onCompletePlan,
  preselectedServiceId,
  activeTourTarget,
  onTourAction,
}: MyHomeViewProps) {
  const openIssuesCount = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem)
    .filter((r) => !r.isCompleted).length;

  const sections: Array<{
    id: MyHomeSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "services", label: "My Services", icon: Wrench },
    { id: "care", label: "Care", icon: CalendarClock },
    {
      id: "issues",
      label: "Issues",
      icon: ShieldAlert,
      badge: openIssuesCount > 0 ? openIssuesCount : undefined,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Unified Header & Segmented Control */}
      <div className="space-y-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            My Home
          </h1>
          <p className="text-xs text-slate-500">
            Service history, care checklists, and issue resolution
          </p>
        </div>

        <div
          data-tour="my-home-tabs"
          role="tablist"
          aria-label="My Home sections"
          className={`grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded-2xl transition-all ${
            activeTourTarget === "my-home-tabs"
              ? "ring-2 ring-purple-600 ring-offset-2"
              : ""
          }`}
        >
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            const targetKey = `my-home-tab-${sec.id}`;
            const isHighlighted = activeTourTarget === targetKey;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                data-tour-target={targetKey}
                aria-selected={active}
                onClick={() => {
                  onSelectSection(sec.id);
                  onTourAction?.(
                    sec.id === "services"
                      ? "select_section_services"
                      : sec.id === "care"
                        ? "select_section_care"
                        : "select_section_issues"
                  );
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold transition-all min-h-[40px] ${
                  active
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                } ${isHighlighted ? "ring-2 ring-purple-600" : ""}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{sec.label}</span>
                {sec.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500 text-white leading-none">
                    {sec.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Content */}
      {activeSection === "services" && (
        <MyServicesView
          serviceRecords={serviceRecords}
          onSaveService={onSaveService}
          onDeleteService={onDeleteService}
          onReportIssue={onReportIssue}
          modalOpen={modalOpen}
          setModalOpen={setModalOpen}
          editingRecord={editingRecord}
          setEditingRecord={setEditingRecord}
          activeTourTarget={activeTourTarget}
          onTourAction={onTourAction}
        />
      )}

      {activeSection === "care" && (
        <CareRecoveryView
          mode="care"
          serviceRecords={serviceRecords}
          checklistItems={checklistItems}
          nextNeeds={nextNeeds}
          onToggleChecklist={onToggleChecklist}
          onCreateRecoveryIssue={onCreateRecoveryIssue}
          onUpdateRecoveryItem={onUpdateRecoveryItem}
          onCreatePlan={onCreatePlan}
          onCompletePlan={onCompletePlan}
          preselectedServiceId={preselectedServiceId}
          activeTourTarget={activeTourTarget}
          onTourAction={onTourAction}
        />
      )}

      {activeSection === "issues" && (
        <CareRecoveryView
          mode="issues"
          serviceRecords={serviceRecords}
          checklistItems={checklistItems}
          nextNeeds={nextNeeds}
          onToggleChecklist={onToggleChecklist}
          onCreateRecoveryIssue={onCreateRecoveryIssue}
          onUpdateRecoveryItem={onUpdateRecoveryItem}
          onCreatePlan={onCreatePlan}
          onCompletePlan={onCompletePlan}
          preselectedServiceId={preselectedServiceId}
          activeTourTarget={activeTourTarget}
          onTourAction={onTourAction}
        />
      )}
    </div>
  );
}
