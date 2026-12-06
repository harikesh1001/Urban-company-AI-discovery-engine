"use client";

import React from "react";
import {
  Plus,
  Wrench,
  ShieldAlert,
  CalendarClock,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  Home,
  Compass,
  ListChecks,
} from "lucide-react";
import {
  INTERACTIVE_SCENARIOS,
  type ScenarioId,
} from "./GuidedWalkthrough";
import {
  formatCategoryLabel,
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  type CompanionDestination,
  type MyHomeSection,
} from "./types";

interface HomeDashboardProps {
  profile: any;
  serviceRecords: any[];
  checklistItems: any[];
  nextNeeds: any[];
  onNavigate: (dest: CompanionDestination, section?: MyHomeSection) => void;
  onOpenAddService: () => void;
  onLoadDemo: () => Promise<void>;
  onStartTour: () => void;
  onStartScenario: (id: ScenarioId) => void;
  activeTourTarget?: string | null;
}

export function HomeDashboard({
  profile,
  serviceRecords,
  checklistItems,
  nextNeeds,
  onNavigate,
  onOpenAddService,
  onLoadDemo,
  onStartTour,
  onStartScenario,
  activeTourTarget,
}: HomeDashboardProps) {
  const [showScenarios, setShowScenarios] = React.useState(false);
  const recoveryItems = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem);
  const openRecoveryItems = recoveryItems.filter((r) => !r.isCompleted);
  const openRecoveryCount = openRecoveryItems.length;

  const uniqueAssets = new Set(
    serviceRecords
      .map((r) => (r.providerOrBrand || r.title || "").trim())
      .filter(Boolean)
  ).size;

  const activeReminders = nextNeeds.filter((n) => n.status !== "COMPLETED");

  const aiSuggestions = serviceRecords.slice(0, 3).map((r) => ({
    id: `ai-sug-${r.id}`,
    appliance: r.providerOrBrand || r.title,
    action: "Review post-service checklist & inspect for recurring issues",
    interval: r.warrantyExpiresAt
      ? `Warranty until ${String(r.warrantyExpiresAt).slice(0, 10)}`
      : "Based on saved visit",
  }));

  if (serviceRecords.length === 0) {
    return (
      <div className="space-y-5">
        <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-800 border border-purple-200">
            <Home className="w-3 h-3" />
            {profile?.displayName} • {profile?.city}
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Welcome to Home Care
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Keep a verified memory of every AC service, appliance repair, and home clean—so warranties and follow-ups stay organized.
            </p>
          </div>
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenAddService}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Add Your First Service
            </button>
            <button
              type="button"
              onClick={() => void onLoadDemo()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 min-h-[44px]"
            >
              <Sparkles className="w-4 h-4 text-purple-700" />
              Explore Sample Household
            </button>
            <button
              type="button"
              onClick={onStartTour}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-semibold bg-purple-50 border border-purple-200 text-purple-900 hover:bg-purple-100 min-h-[44px]"
            >
              <Compass className="w-4 h-4 text-purple-700" />
              Take a guided tour
            </button>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            How it works
          </h2>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="font-semibold text-slate-900">1. Save Service Memory</div>
              <p className="text-slate-600 text-[11px] mt-0.5">
                Log appliances, dates, technician notes, and warranty expiry.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="font-semibold text-slate-900">2. Manage Care &amp; Issues</div>
              <p className="text-slate-600 text-[11px] mt-0.5">
                Complete checklists or track follow-up issues across 5 stages.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="font-semibold text-slate-900">3. Ask Your AI Companion</div>
              <p className="text-slate-600 text-[11px] mt-0.5">
                Get answers grounded strictly in your saved household history.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Household Overview Hero */}
      <section
        data-tour="home-overview"
        className={`bg-gradient-to-br from-neutral-950 via-neutral-900 to-purple-950 text-white rounded-3xl p-5 shadow-md space-y-4 transition-all ${
          activeTourTarget === "home-overview"
            ? "ring-2 ring-purple-400 ring-offset-2"
            : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-purple-200 truncate">
              {profile?.displayName} • {profile?.city}
            </div>
            <h1 className="text-lg font-bold tracking-tight mt-0.5">
              Your Home Care
            </h1>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15 shrink-0">
            {uniqueAssets} {uniqueAssets === 1 ? "asset" : "assets"} •{" "}
            {serviceRecords.length}{" "}
            {serviceRecords.length === 1 ? "service" : "services"}
          </span>
        </div>

        <p className="text-xs text-slate-200 leading-relaxed">
          {openRecoveryCount > 0
            ? `${openRecoveryCount} open ${openRecoveryCount === 1 ? "issue needs" : "issues need"} attention and ${activeReminders.length} care ${activeReminders.length === 1 ? "reminder" : "reminders"} upcoming.`
            : `All ${serviceRecords.length} saved service records are up to date with ${activeReminders.length} upcoming ${activeReminders.length === 1 ? "reminder" : "reminders"}.`}
        </p>

        {/* One-Thumb Quick Actions */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenAddService}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-white text-neutral-950 text-[11px] font-semibold hover:bg-slate-100 min-h-[56px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("my_home", "issues")}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-white/10 border border-white/15 text-white text-[11px] font-semibold hover:bg-white/15 min-h-[56px]"
          >
            <ShieldAlert className="w-4 h-4 text-amber-300" />
            <span>Issues</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("ai_companion")}
            className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-2xl bg-white/10 border border-white/15 text-white text-[11px] font-semibold hover:bg-white/15 min-h-[56px]"
          >
            <Sparkles className="w-4 h-4 text-purple-300" />
            <span>Ask AI</span>
          </button>
        </div>
      </section>

      {/* Guided Tour & Try It Yourself Scenarios */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onStartTour}
            className="text-left p-3.5 rounded-2xl bg-purple-50 border border-purple-200 flex items-center gap-2.5 hover:bg-purple-100/70 transition-colors"
          >
            <span className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-purple-950 truncate">
                Take a tour
              </div>
              <div className="text-[10px] text-purple-800 truncate">
                7-step guide
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setShowScenarios((v) => !v)}
            aria-expanded={showScenarios}
            className="text-left p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center gap-2.5 hover:bg-slate-50 transition-colors"
          >
            <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
              <ListChecks className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">
                Explore with scenarios
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                3 guided tasks
              </div>
            </div>
          </button>
        </div>

        {showScenarios && (
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Try It Yourself
            </div>
            {INTERACTIVE_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setShowScenarios(false);
                  onStartScenario(sc.id);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-purple-50 border border-slate-200/80 hover:border-purple-200 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {sc.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {sc.subtitle}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Unresolved Issues Priority Banner */}
      {openRecoveryCount > 0 && (
        <button
          type="button"
          onClick={() => onNavigate("my_home", "issues")}
          className="w-full text-left p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 shadow-2xs hover:bg-amber-100/70 transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-amber-950">
                {openRecoveryCount} Open{" "}
                {openRecoveryCount === 1 ? "Issue" : "Issues"}
              </div>
              <div className="text-[11px] text-amber-900 truncate mt-0.5">
                {openRecoveryItems[0]?.summary}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-amber-800 shrink-0" />
        </button>
      )}

      {/* Horizontal Scrollable Upcoming Care & Suggestions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Upcoming Care</h2>
            <p className="text-[11px] text-slate-500">
              Reminders &amp; suggested follow-ups
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("my_home", "care")}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-purple-700"
          >
            Manage <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeReminders.length === 0 && aiSuggestions.length === 0 ? (
          <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
            No upcoming care reminders scheduled yet.
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x -mx-4 px-4 pb-1">
            {activeReminders.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => onNavigate("my_home", "care")}
                className="w-[252px] shrink-0 snap-start text-left p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    <CalendarClock className="w-3 h-3" />
                    Reminder
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">
                    {String(plan.plannedDate).slice(0, 10)}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {plan.title}
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-2">
                  {formatCategoryLabel(plan.category)}
                  {plan.reminderNote ? ` • ${plan.reminderNote}` : ""}
                </div>
              </button>
            ))}

            {aiSuggestions.map((sug) => (
              <button
                key={sug.id}
                type="button"
                onClick={() => onNavigate("my_home", "care")}
                className="w-[252px] shrink-0 snap-start text-left p-4 rounded-2xl bg-purple-50/70 border border-purple-200/80 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                    <Sparkles className="w-3 h-3" />
                    Suggested
                  </span>
                  <span className="text-[10px] font-medium text-purple-700 truncate">
                    {sug.interval}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {sug.appliance}
                </div>
                <div className="text-[11px] text-slate-700 line-clamp-2">
                  {sug.action}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recent Services List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Recent Services
            </h2>
            <p className="text-[11px] text-slate-500">
              Saved household service history
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("my_home", "services")}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-purple-700"
          >
            View All <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {serviceRecords.slice(0, 4).map((rec) => (
            <button
              key={rec.id}
              type="button"
              onClick={() => onNavigate("my_home", "services")}
              className="w-full text-left flex items-center gap-3 p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs hover:border-slate-300 transition-colors"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {rec.title}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {formatCategoryLabel(rec.category)} •{" "}
                  {String(rec.serviceDate).slice(0, 10)}
                  {rec.providerOrBrand ? ` • ${rec.providerOrBrand}` : ""}
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
