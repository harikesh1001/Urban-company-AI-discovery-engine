"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  X,
  Compass,
  CheckCircle2,
  Play,
} from "lucide-react";

export type ScenarioId =
  | "service_history"
  | "next_maintenance"
  | "resolve_issue"
  | "ask_ai";

export interface ScenarioStepDef {
  title: string;
  instruction: string;
  target: string;
  destination: "home" | "my_home" | "ai_companion";
  section?: "services" | "care" | "issues";
  actionLabel?: string;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  shortTitle: string;
  title: string;
  purpose: string;
  disclaimer?: string;
  steps: ScenarioStepDef[];
}

export const GUIDED_SCENARIOS: ScenarioDefinition[] = [
  {
    id: "service_history",
    shortTitle: "1. Service History",
    title: "Check your service history",
    purpose: "Find the previous AC service and inspect its saved details.",
    steps: [
      {
        title: "Navigate to My Home",
        instruction: "Open the My Home tab in the bottom navigation bar.",
        target: "nav-my-home",
        destination: "home",
      },
      {
        title: "Open My Services",
        instruction: "Select the My Services section at the top of My Home.",
        target: "my-home-tab-services",
        destination: "my_home",
        section: "services",
      },
      {
        title: "Select the AC service card",
        instruction:
          "Tap the AC service card to open its full-screen Service Details.",
        target: "service-memory-card",
        destination: "my_home",
        section: "services",
      },
      {
        title: "Inspect saved service date & details",
        instruction:
          "Review the service date, work completed, technician notes, and any saved warranty terms.",
        target: "service-detail-date",
        destination: "my_home",
        section: "services",
      },
    ],
  },
  {
    id: "next_maintenance",
    shortTitle: "2. Maintenance",
    title: "Prepare for maintenance",
    purpose: "Understand how a customer manages home care checklists and reminders.",
    steps: [
      {
        title: "Navigate to My Home",
        instruction: "Open the My Home tab in the bottom navigation bar.",
        target: "nav-my-home",
        destination: "home",
      },
      {
        title: "Select Care",
        instruction: "Choose the Care tab inside My Home.",
        target: "my-home-tab-care",
        destination: "my_home",
        section: "care",
      },
      {
        title: "Open a maintenance checklist",
        instruction:
          "View the Care Checklist cards linked to your saved service visits.",
        target: "care-checklist-section",
        destination: "my_home",
        section: "care",
      },
      {
        title: "Review the tasks",
        instruction:
          "Tap any checklist task to toggle completion as you verify post-service care.",
        target: "care-checklist-section",
        destination: "my_home",
        section: "care",
      },
      {
        title: "Add or inspect a maintenance reminder",
        instruction:
          "Review upcoming reminders or tap + Add Reminder to schedule your next check.",
        target: "care-reminder-section",
        destination: "my_home",
        section: "care",
      },
    ],
  },
  {
    id: "resolve_issue",
    shortTitle: "3. Issue Resolution",
    title: "Resolve a service issue",
    purpose: "Follow up on a service-related problem across 5 clear stages.",
    disclaimer:
      "This does not submit a real Urban Company support request or trigger live professional dispatch.",
    steps: [
      {
        title: "Navigate to My Home",
        instruction: "Open the My Home tab in the bottom navigation bar.",
        target: "nav-my-home",
        destination: "home",
      },
      {
        title: "Select Issues",
        instruction: "Choose the Issues tab inside My Home.",
        target: "my-home-tab-issues",
        destination: "my_home",
        section: "issues",
      },
      {
        title: "Open the existing issue",
        instruction:
          "Inspect the active post-service issue card in the Recovery Tracker.",
        target: "issue-tracker",
        destination: "my_home",
        section: "issues",
      },
      {
        title: "Review the recovery stages",
        instruction:
          "Follow progress across 5 stages: Reported → Details → Action → Follow-up → Resolved.",
        target: "issue-stages",
        destination: "my_home",
        section: "issues",
      },
      {
        title: "Report or update an issue",
        instruction:
          "Tap Report Issue or Add follow-up update to record status changes locally.",
        target: "issue-report-btn",
        destination: "my_home",
        section: "issues",
      },
    ],
  },
  {
    id: "ask_ai",
    shortTitle: "4. AI Companion",
    title: "Ask the AI Companion",
    purpose: "Retrieve an answer grounded in saved household service history.",
    steps: [
      {
        title: "Navigate to AI Companion",
        instruction: "Tap AI Companion in the bottom navigation bar.",
        target: "nav-ai-companion",
        destination: "home",
      },
      {
        title: "Select or enter the question",
        instruction:
          'Tap the suggested chip "When was my AC last serviced?" or type it below.',
        target: "ai-suggested-chips",
        destination: "ai_companion",
        actionLabel: 'Try: "When was my AC last serviced?"',
      },
      {
        title: "Submit the question",
        instruction:
          "Send the question using the persistent composer at the bottom.",
        target: "ai-composer",
        destination: "ai_companion",
      },
      {
        title: "Review the answer",
        instruction:
          "Read the grounded answer. If details are missing, the AI abstains instead of inventing an answer.",
        target: "ai-chat-thread",
        destination: "ai_companion",
      },
      {
        title: "Inspect the source citation",
        instruction:
          "Tap the expandable source citation card beneath the answer to verify the saved record.",
        target: "ai-chat-thread",
        destination: "ai_companion",
      },
    ],
  },
];

export function getActiveScenarioStep(
  scenarioId: ScenarioId | null,
  stepNum: number
): ScenarioStepDef | null {
  if (!scenarioId) return null;
  const sc = GUIDED_SCENARIOS.find((s) => s.id === scenarioId);
  if (!sc) return null;
  return sc.steps[Math.min(sc.steps.length - 1, Math.max(0, stepNum - 1))] ?? null;
}

interface ScenarioPanelProps {
  variant: "desktop" | "mobile";
  scenarioId: ScenarioId;
  scenarioStep: number;
  onSelectScenario: (id: ScenarioId) => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onResetScenario: () => void;
  onExit: () => void;
  onTryAiQuestion: () => void;
}

export function ScenarioWalkthroughPanel({
  variant,
  scenarioId,
  scenarioStep,
  onSelectScenario,
  onNextStep,
  onPrevStep,
  onResetScenario,
  onExit,
  onTryAiQuestion,
}: ScenarioPanelProps) {
  const [collapsed, setCollapsed] = useState(false);

  const scenario =
    GUIDED_SCENARIOS.find((s) => s.id === scenarioId) ?? GUIDED_SCENARIOS[0];
  const total = scenario.steps.length;
  const currentStep = scenario.steps[Math.min(total - 1, Math.max(0, scenarioStep - 1))];

  useEffect(() => {
    if (!currentStep?.target) return;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-tour-target="${currentStep.target}"]`);
      if (el && typeof (el as HTMLElement).scrollIntoView === "function") {
        (el as HTMLElement).scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }
    }, 100);
    return () => window.clearTimeout(timer);
  }, [scenarioId, scenarioStep, currentStep?.target]);

  if (variant === "mobile") {
    return (
      <div
        role="region"
        aria-label={`Guided scenario: ${scenario.title}`}
        className="lg:hidden absolute inset-x-3 bottom-[76px] z-30 pointer-events-auto"
      >
        <div className="bg-white rounded-3xl border border-purple-200 shadow-2xl p-3.5 space-y-2.5">
          {/* Header & Collapse */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="flex items-center gap-2 min-w-0 text-left"
            >
              <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Compass className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 truncate">
                  {scenario.title}
                </div>
                <div className="text-[10px] font-semibold text-purple-700">
                  Step {scenarioStep} of {total}
                </div>
              </div>
              {collapsed ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>
            <button
              type="button"
              onClick={onExit}
              aria-label="Exit guided experience"
              className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!collapsed && (
            <>
              {/* Compact Scenario Selector */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {GUIDED_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onSelectScenario(sc.id)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 border ${
                      sc.id === scenario.id
                        ? "bg-purple-700 text-white border-purple-700"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {sc.shortTitle}
                  </button>
                ))}
              </div>

              {/* Progress */}
              <div
                className="grid gap-1"
                style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
              >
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
                <div className="font-bold text-slate-900">{currentStep.title}</div>
                <p className="text-slate-600 leading-snug">{currentStep.instruction}</p>
                {scenario.disclaimer && (
                  <p className="text-[10px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    {scenario.disclaimer}
                  </p>
                )}
              </div>

              {currentStep.actionLabel && (
                <button
                  type="button"
                  onClick={onTryAiQuestion}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-[11px] font-semibold"
                >
                  <Play className="w-3 h-3 fill-current" />
                  {currentStep.actionLabel}
                </button>
              )}

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onPrevStep}
                  disabled={scenarioStep === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 min-h-[34px]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                {scenarioStep < total ? (
                  <button
                    type="button"
                    onClick={onNextStep}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-neutral-950 text-white text-xs font-semibold min-h-[34px]"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onExit}
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold min-h-[34px]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Done
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Desktop Left-Side Scenario Panel (uses empty space beside the centered phone)
  return (
    <aside
      aria-label="Home Care Companion Guided Scenarios"
      className="hidden lg:flex w-[400px] max-h-[min(844px,calc(100dvh-2.5rem))] bg-white/95 backdrop-blur rounded-3xl border border-white/15 shadow-2xl p-6 flex-col gap-4 text-slate-900 overflow-y-auto"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-700">
            <Compass className="w-3.5 h-3.5" />
            Guided Experience
          </div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 mt-0.5">
            Home Care Companion
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Interactive walkthrough synchronized with the mobile app beside you.
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0"
        >
          Exit walkthrough
        </button>
      </div>

      {/* 4-Scenario Selector */}
      <div className="grid grid-cols-2 gap-2">
        {GUIDED_SCENARIOS.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              className={`text-left p-2.5 rounded-2xl border text-xs transition-all ${
                active
                  ? "bg-purple-50 border-purple-300 text-purple-950 shadow-2xs"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <div className="font-bold truncate">{sc.shortTitle}</div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                {sc.steps.length} steps
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Scenario Details & Progress */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">{scenario.title}</h3>
          <span className="text-[11px] font-bold text-purple-700 shrink-0">
            Step {scenarioStep} of {total}
          </span>
        </div>
        <p className="text-xs text-slate-600">{scenario.purpose}</p>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        >
          {scenario.steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx + 1 <= scenarioStep ? "bg-purple-600" : "bg-slate-200"
              }`}
            />
          ))}
        </div>
        {scenario.disclaimer && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
            {scenario.disclaimer}
          </div>
        )}
      </div>

      {/* Numbered Steps List */}
      <ol className="space-y-2 flex-1">
        {scenario.steps.map((st, idx) => {
          const stepNum = idx + 1;
          const isCurrent = stepNum === scenarioStep;
          const isDone = stepNum < scenarioStep;
          return (
            <li
              key={st.title}
              className={`p-3 rounded-2xl border text-xs transition-all ${
                isCurrent
                  ? "bg-white border-purple-400 ring-2 ring-purple-100 shadow-xs"
                  : isDone
                    ? "bg-emerald-50/40 border-emerald-200 text-slate-700"
                    : "bg-white/60 border-slate-200 text-slate-500"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                    isCurrent
                      ? "bg-purple-700 text-white"
                      : isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {stepNum}
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-slate-900">{st.title}</div>
                  {isCurrent && (
                    <p className="text-slate-600 leading-relaxed">
                      {st.instruction}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {currentStep.actionLabel && (
        <button
          type="button"
          onClick={onTryAiQuestion}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-semibold hover:bg-purple-100"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {currentStep.actionLabel}
        </button>
      )}

      {/* Controls */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onResetScenario}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevStep}
            disabled={scenarioStep === 1}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          {scenarioStep < total ? (
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Done
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

interface WelcomeOverlayProps {
  open: boolean;
  onStartGuided: () => void;
  onExploreIndependently: () => void;
}

export function WelcomeOverlay({
  open,
  onStartGuided,
  onExploreIndependently,
}: WelcomeOverlayProps) {
  if (!open) return null;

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
            onClick={onStartGuided}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 min-h-[44px]"
          >
            <Compass className="w-4 h-4" />
            Start guided experience
          </button>
          <button
            type="button"
            onClick={onExploreIndependently}
            className="w-full py-3 px-4 rounded-2xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 min-h-[44px]"
          >
            Explore independently
          </button>
        </div>
      </div>
    </div>
  );
}
