"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Compass,
  CheckCircle2,
  ListChecks,
} from "lucide-react";

export const TOTAL_WALKTHROUGH_STEPS = 7;

export type ScenarioId = "service_history" | "next_maintenance" | "resolve_issue";

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  subtitle: string;
  steps: Array<{
    title: string;
    instruction: string;
    hint: string;
  }>;
}

export const INTERACTIVE_SCENARIOS: ScenarioDefinition[] = [
  {
    id: "service_history",
    title: "Check your service history",
    subtitle: "Find when your AC was last serviced",
    steps: [
      {
        title: "Open My Home",
        instruction: "Tap the My Home tab in the bottom navigation bar.",
        hint: "My Home holds your services, care checklists, and issues.",
      },
      {
        title: "Select My Services",
        instruction: "Make sure the My Services section is selected at the top.",
        hint: "Use category chips or search to filter your saved visits.",
      },
      {
        title: "Open the AC service",
        instruction: "Tap on an AC service card to open its full-screen details.",
        hint: "You will see work completed, notes, and any saved warranty.",
      },
      {
        title: "Find the last service date",
        instruction:
          "Check the service date shown under the title, then tap Back when done.",
        hint: "The AI Companion also uses this exact saved date to answer questions.",
      },
    ],
  },
  {
    id: "next_maintenance",
    title: "Prepare for your next maintenance",
    subtitle: "Inspect checklists & add a care reminder",
    steps: [
      {
        title: "Open Care",
        instruction: "In My Home, select the Care tab in the segmented control.",
        hint: "Care shows post-service checklists, reminders, and warranty notes.",
      },
      {
        title: "Inspect a care checklist",
        instruction:
          "Tap any Care Checklist card to toggle its completion status.",
        hint: "Checklists help you verify key steps after a technician visit.",
      },
      {
        title: "Add or review a reminder",
        instruction:
          "Tap + Add Reminder to schedule an upcoming maintenance check, or review existing reminders.",
        hint: "Your scheduled reminders appear on both Home and Care.",
      },
    ],
  },
  {
    id: "resolve_issue",
    title: "Resolve a service issue",
    subtitle: "Report an issue & track 5-stage progress",
    steps: [
      {
        title: "Open Issues",
        instruction: "In My Home, select the Issues tab in the segmented control.",
        hint: "Issues keeps post-service follow-ups organized in one place.",
      },
      {
        title: "Review the issue tracker",
        instruction:
          "Inspect the 5-stage progress timeline (Reported → Details → Action → Follow-up → Resolved).",
        hint: "Each card shows the current stage and any follow-up updates.",
      },
      {
        title: "Report or update an issue",
        instruction:
          "Tap Report Issue (or Add follow-up update) to see how issues are logged and tracked.",
        hint: "Note: live Urban Company support & dispatch are not connected.",
      },
    ],
  },
];

interface GuidedWalkthroughProps {
  mode: "none" | "welcome" | "tour" | "scenario";
  tourStep: number; // 1..7
  activeTarget?: string | null;
  scenarioId: ScenarioId | null;
  scenarioStep: number; // 1..N
  onStartTour: () => void;
  onExploreOnOwn: () => void;
  onNextTour: () => void;
  onBackTour: () => void;
  onSkipTour: () => void;
  onFinishTour: () => void;
  onTryExampleQuestion: () => void;
  onStartScenario: (id: ScenarioId) => void;
  onNextScenarioStep: () => void;
  onBackScenarioStep: () => void;
  onExitScenario: () => void;
}

export function GuidedWalkthrough({
  mode,
  tourStep,
  activeTarget,
  scenarioId,
  scenarioStep,
  onStartTour,
  onExploreOnOwn,
  onNextTour,
  onBackTour,
  onSkipTour,
  onFinishTour,
  onTryExampleQuestion,
  onNextScenarioStep,
  onBackScenarioStep,
  onExitScenario,
}: GuidedWalkthroughProps) {
  const [spotlight, setSpotlight] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
    placeCardTop: boolean;
  } | null>(null);

  useEffect(() => {
    if (mode !== "tour" || !activeTarget) {
      setSpotlight(null);
      return;
    }

    const measure = () => {
      const frame = document.querySelector('[data-phone-frame="true"]');
      const target = document.querySelector(`[data-tour="${activeTarget}"]`);
      if (!frame || !target) {
        setSpotlight(null);
        return;
      }
      const frameRect = frame.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const pad = 6;
      const x = Math.max(8, targetRect.left - frameRect.left - pad);
      const y = Math.max(8, targetRect.top - frameRect.top - pad);
      const maxWidth = Math.max(40, frameRect.width - x - 8);
      const width = Math.min(targetRect.width + pad * 2, maxWidth);
      const height = Math.min(targetRect.height + pad * 2, frameRect.height - y - 78);
      const centerY = y + height / 2;
      setSpotlight({
        x,
        y,
        width: Math.max(40, width),
        height: Math.max(36, height),
        placeCardTop: centerY > frameRect.height * 0.52,
      });
    };

    const targetEl = document.querySelector(`[data-tour="${activeTarget}"]`);
    if (targetEl && typeof (targetEl as HTMLElement).scrollIntoView === "function") {
      (targetEl as HTMLElement).scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }

    measure();
    const t1 = window.setTimeout(measure, 120);
    const t2 = window.setTimeout(measure, 300);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [mode, tourStep, activeTarget]);

  if (mode === "none") return null;

  // Part 2: Simplified First-Time Welcome Overlay
  if (mode === "welcome") {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to your Home Care Companion"
        className="absolute inset-0 z-40 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="w-full bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 space-y-4">
          <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Welcome to your Home Care Companion
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Manage your home services, maintenance, and service-related issues in one place, with AI-powered assistance.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onStartTour}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 min-h-[44px]"
            >
              <Compass className="w-4 h-4" />
              Start guided tour
            </button>
            <button
              type="button"
              onClick={onExploreOnOwn}
              className="w-full py-3 px-4 rounded-2xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 min-h-[44px]"
            >
              Explore on my own
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Part 2C: Interactive Scenario Runner
  if (mode === "scenario" && scenarioId) {
    const scenario = INTERACTIVE_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return null;
    const total = scenario.steps.length;
    const current = scenario.steps[Math.min(scenarioStep - 1, total - 1)];

    return (
      <div
        role="dialog"
        aria-modal="false"
        aria-label={`Scenario: ${scenario.title}`}
        className="absolute inset-x-3 bottom-[76px] z-30 pointer-events-auto"
      >
        <div className="w-full bg-white rounded-3xl border border-purple-200 shadow-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <ListChecks className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-700 truncate">
                  {scenario.title}
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  Step {scenarioStep} of {total}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitScenario}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded-xl border border-slate-200 shrink-0"
            >
              Exit scenario
            </button>
          </div>

          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
            {scenario.steps.map((_, idx) => (
              <div
                key={idx}
                className={`h-1 rounded-full ${
                  idx + 1 <= scenarioStep ? "bg-purple-600" : "bg-slate-200"
                }`}
              />
            ))}
          </div>

          <div className="space-y-1 text-xs">
            <div className="font-bold text-slate-900">{current.title}</div>
            <p className="text-slate-700 leading-relaxed">{current.instruction}</p>
            <p className="text-[11px] text-slate-500">{current.hint}</p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={onBackScenarioStep}
              disabled={scenarioStep === 1}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 min-h-[36px]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </button>
            {scenarioStep < total ? (
              <button
                type="button"
                onClick={onNextScenarioStep}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold min-h-[36px]"
              >
                Next step
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onExitScenario}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold min-h-[36px]"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Part 3: Dark Spotlight Interactive 7-Step Tour
  const isCenteredStep = tourStep === 7;
  const cardPlacementClass = isCenteredStep
    ? "absolute inset-0 z-40 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
    : spotlight?.placeCardTop
      ? "absolute inset-x-3 top-[92px] z-40 pointer-events-auto"
      : "absolute inset-x-3 bottom-[76px] z-40 pointer-events-auto";

  return (
    <>
      {!isCenteredStep && spotlight && (
        <div
          aria-hidden="true"
          className="absolute z-30 pointer-events-none rounded-2xl border-2 border-purple-400 transition-all duration-200"
          style={{
            left: spotlight.x,
            top: spotlight.y,
            width: spotlight.width,
            height: spotlight.height,
            boxShadow:
              "0 0 0 4px rgba(168, 85, 247, 0.32), 0 0 0 9999px rgba(2, 6, 23, 0.72)",
          }}
        />
      )}

      {!isCenteredStep && !spotlight && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-30 pointer-events-none bg-slate-950/65"
        />
      )}

      <div
        role="dialog"
        aria-modal={isCenteredStep ? "true" : "false"}
        aria-label={`Guided Tour Step ${tourStep} of ${TOTAL_WALKTHROUGH_STEPS}`}
        className={cardPlacementClass}
      >
      <div className="w-full max-h-[75dvh] overflow-y-auto bg-white rounded-3xl border border-purple-200 shadow-2xl p-4 space-y-3">
        {/* Progress & Skip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-[11px] font-bold text-purple-800">
              Step {tourStep} of {TOTAL_WALKTHROUGH_STEPS}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSkipTour}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 rounded-lg"
            >
              Skip Tour
            </button>
            <button
              type="button"
              onClick={onSkipTour}
              aria-label="Close guided tour"
              className="p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: TOTAL_WALKTHROUGH_STEPS }).map((_, idx) => (
            <div
              key={idx}
              className={`h-1 rounded-full transition-colors ${
                idx + 1 <= tourStep ? "bg-purple-600" : "bg-slate-200"
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        {tourStep === 1 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              1. Home Overview
            </h2>
            <p className="text-slate-600 leading-relaxed">
              This is your household overview. See quick actions, upcoming care reminders, recent services, and any open issues that need attention.
            </p>
            <p className="text-[11px] font-medium text-purple-800">
              Try: Swipe the Upcoming Care cards or tap Next to visit My Home.
            </p>
          </div>
        )}

        {tourStep === 2 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              2. My Home — 3 Unified Sections
            </h2>
            <p className="text-slate-600 leading-relaxed">
              My Home organizes everything in one place across three tabs: <strong>My Services</strong>, <strong>Care</strong>, and <strong>Issues</strong>.
            </p>
            <p className="text-[11px] font-medium text-purple-800">
              Try: Tap between tabs above, or tap Next to inspect My Services.
            </p>
          </div>
        )}

        {tourStep === 3 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              3. My Services &amp; Service Memory
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Tap any saved service card to open its full-screen details—including service date, category, brand/provider, notes, and warranty info.
            </p>
            <p className="text-[11px] font-medium text-purple-800">
              Try: Tap the highlighted service card above to view details, then tap Back.
            </p>
          </div>
        )}

        {tourStep === 4 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              4. Care &amp; Maintenance
            </h2>
            <p className="text-slate-600 leading-relaxed">
              View post-service care checklists, tap items to mark them complete, and add upcoming maintenance reminders with <strong>+ Add Reminder</strong>.
            </p>
            <p className="text-[11px] font-medium text-purple-800">
              Try: Tap a checklist card above or tap Next to see Issue Resolution.
            </p>
          </div>
        )}

        {tourStep === 5 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              5. Issue Resolution
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Report a service-related issue and track it across 5 stages. Note: live Urban Company support and professional dispatch are not connected.
            </p>
            <p className="text-[11px] font-medium text-purple-800">
              Try: Tap Report Issue or Add follow-up update, or tap Next for AI Companion.
            </p>
          </div>
        )}

        {tourStep === 6 && (
          <div className="space-y-2 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              6. AI Companion
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Ask natural-language questions grounded strictly in your saved service records with source citations. If info isn&apos;t saved, it tells you rather than guessing.
            </p>
            <button
              type="button"
              onClick={onTryExampleQuestion}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-[11px] font-semibold hover:bg-purple-100"
            >
              <Play className="w-3 h-3 fill-current" />
              Try: &ldquo;When was my AC last serviced?&rdquo;
            </button>
          </div>
        )}

        {tourStep === 7 && (
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <h2 className="text-base font-bold text-slate-900">
                7. You&apos;re all set!
              </h2>
            </div>
            <p className="text-slate-600 leading-relaxed">
              You can now manage saved services, track care checklists and reminders, log post-service issues, and ask your AI Companion questions grounded in your household history.
            </p>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
              Want hands-on practice? Try <strong>Explore with scenarios</strong> on Home or restart this tour anytime from <strong>Profile &amp; Help</strong>.
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={onBackTour}
            disabled={tourStep === 1}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 min-h-[38px]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {tourStep < TOTAL_WALKTHROUGH_STEPS ? (
            <button
              type="button"
              onClick={onNextTour}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 min-h-[38px]"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinishTour}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-semibold hover:bg-purple-800 min-h-[38px]"
            >
              Finish
            </button>
          )}
        </div>
      </div>
      </div>
    </>
  );
}
