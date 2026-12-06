"use client";

import React from "react";
import {
  Plus,
  Wrench,
  ShieldAlert,
  CalendarClock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Home,
} from "lucide-react";
import {
  formatCategoryLabel,
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  resolveRecordProvenance,
  type CompanionDestination,
} from "./types";

interface HomeDashboardProps {
  profile: any;
  serviceRecords: any[];
  checklistItems: any[];
  nextNeeds: any[];
  onNavigate: (dest: CompanionDestination) => void;
  onOpenAddService: () => void;
  onLoadDemo: () => Promise<void>;
}

export function HomeDashboard({
  profile,
  serviceRecords,
  checklistItems,
  nextNeeds,
  onNavigate,
  onOpenAddService,
  onLoadDemo,
}: HomeDashboardProps) {
  const recoveryItems = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem);
  const openRecoveryCount = recoveryItems.filter((r) => !r.isCompleted).length;

  const uniqueAssets = new Set(
    serviceRecords
      .map((r) => (r.providerOrBrand || r.title || "").trim())
      .filter(Boolean)
  ).size;

  const activeReminders = nextNeeds.filter((n) => n.status !== "COMPLETED");

  // AI-suggested follow-ups derived strictly from saved records (distinct from customer-scheduled reminders)
  const aiSuggestions = serviceRecords.slice(0, 2).map((r) => ({
    id: `ai-sug-${r.id}`,
    appliance: r.providerOrBrand || r.title,
    action: `Review post-service checklist & inspect for recurring issues`,
    interval: r.warrantyExpiresAt
      ? `Warranty note until ${String(r.warrantyExpiresAt).slice(0, 10)}`
      : "Based on saved visit",
    explanation: `Suggested because you logged "${r.title}" on ${String(r.serviceDate).slice(0, 10)}.`,
    source: "AI_SUGGESTED" as const,
  }));

  if (serviceRecords.length === 0) {
    return (
      <div className="space-y-6">
        {/* Welcome */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-800 border border-purple-200">
              <Home className="w-3 h-3" />
              {profile?.displayName} • {profile?.city}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Welcome to your Home Care Companion
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Keep a permanent, verified memory of every AC service, appliance repair, and home clean—so warranty details, technician notes, and seasonal upkeep are never lost.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenAddService}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800"
              >
                <Plus className="w-4 h-4" />
                Add Your First Service
              </button>
              <button
                type="button"
                onClick={() => void onLoadDemo()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
              >
                <Sparkles className="w-4 h-4 text-purple-700" />
                Explore Demo Household (DEMO_DATA)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-7 pt-6 border-t border-slate-100 text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-slate-900">1. Save Service Memory</div>
              <p className="text-slate-600">
                Log appliances, dates, technician notes, and warranty expiry in one place.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-900">2. Track Care &amp; Recovery</div>
              <p className="text-slate-600">
                Complete post-service checklists or log follow-up issues with clear status steps.
              </p>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-900">3. Ask Your AI Companion</div>
              <p className="text-slate-600">
                Get answers grounded strictly in your saved household history.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-purple-700">
            {profile?.displayName} • {profile?.city}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Your Home Care Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {openRecoveryCount > 0
              ? `You have ${openRecoveryCount} open recovery issue(s) and ${activeReminders.length} upcoming care reminder(s).`
              : `All ${serviceRecords.length} saved service records are up to date with ${activeReminders.length} upcoming care reminder(s).`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAddService}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Service
          </button>
          <button
            type="button"
            onClick={() => onNavigate("care_recovery")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
          >
            Care &amp; Recovery
          </button>
        </div>
      </section>

      {/* Household Overview KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: "Registered Assets",
            value: uniqueAssets,
            sub: "Distinct appliances / units",
            icon: Home,
            dest: "my_services" as CompanionDestination,
          },
          {
            label: "Saved Services",
            value: serviceRecords.length,
            sub: profile?.isDemo ? "DEMO_DATA records" : "CUSTOMER_ENTERED",
            icon: Wrench,
            dest: "my_services" as CompanionDestination,
          },
          {
            label: "Open Recovery Issues",
            value: openRecoveryCount,
            sub: `${recoveryItems.length - openRecoveryCount} resolved`,
            icon: ShieldAlert,
            dest: "care_recovery" as CompanionDestination,
          },
          {
            label: "Upcoming Reminders",
            value: activeReminders.length,
            sub: "Customer-scheduled",
            icon: CalendarClock,
            dest: "care_recovery" as CompanionDestination,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.dest)}
              className="text-left bg-white p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-colors shadow-xs"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">{kpi.label}</span>
                <Icon className="w-4 h-4 text-purple-700" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1.5">
                {kpi.value}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</div>
            </button>
          );
        })}
      </section>

      {/* Two-Column Body: Upcoming Care + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Care */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900">Upcoming Care</h2>
              <p className="text-[11px] text-slate-500">
                User-scheduled reminders vs. AI-suggested checks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("care_recovery")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:underline shrink-0"
            >
              Manage <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2.5">
            {activeReminders.map((plan) => (
              <div
                key={plan.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {plan.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 shrink-0">
                    USER_SCHEDULED
                  </span>
                </div>
                <div className="text-[11px] text-slate-600">
                  {formatCategoryLabel(plan.category)} • Due{" "}
                  {String(plan.plannedDate).slice(0, 10)}
                </div>
                {plan.reminderNote && (
                  <p className="text-[11px] text-slate-500">{plan.reminderNote}</p>
                )}
              </div>
            ))}

            {aiSuggestions.map((sug) => (
              <div
                key={sug.id}
                className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {sug.appliance}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-800 shrink-0">
                    AI_SUGGESTED
                  </span>
                </div>
                <div className="text-[11px] text-slate-700">{sug.action}</div>
                <div className="text-[11px] text-slate-500">
                  {sug.interval} — {sug.explanation}
                </div>
              </div>
            ))}

            {activeReminders.length === 0 && aiSuggestions.length === 0 && (
              <p className="text-xs text-slate-500">
                No upcoming care reminders scheduled yet.
              </p>
            )}
          </div>
        </section>

        {/* Recent Service Activity Timeline */}
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Recent Service Activity
              </h2>
              <p className="text-[11px] text-slate-500">
                Verified timeline of saved household services
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("my_services")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:underline"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {serviceRecords.slice(0, 4).map((rec) => (
              <div
                key={rec.id}
                className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-white"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {rec.title}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                        resolveRecordProvenance(rec) === "DEMO_DATA"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {resolveRecordProvenance(rec)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {formatCategoryLabel(rec.category)} •{" "}
                    {String(rec.serviceDate).slice(0, 10)}
                    {rec.providerOrBrand ? ` • ${rec.providerOrBrand}` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
