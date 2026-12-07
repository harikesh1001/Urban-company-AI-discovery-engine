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
  Lightbulb,
  AlertTriangle,
  Layers,
  TrendingUp,
  BookOpen,
} from "lucide-react";

export type ScenarioId =
  | "service_history"
  | "next_maintenance"
  | "resolve_issue"
  | "ask_ai";

export type WalkthroughActionEvent =
  | "navigate_my_home"
  | "navigate_ai_companion"
  | "select_section_services"
  | "select_section_care"
  | "select_section_issues"
  | "open_service_detail"
  | "inspect_service_detail"
  | "inspect_care_checklist"
  | "toggle_care_task"
  | "interact_care_reminder"
  | "inspect_issue_card"
  | "inspect_issue_stages"
  | "open_or_submit_issue"
  | "type_ai_question"
  | "select_ai_chip_and_ask"
  | "submit_ai_question"
  | "review_ai_answer"
  | "expand_ai_citation";

export interface StepProductValue {
  painPoint: string;
  whatWeIntroduced: string;
  howItImproves: string;
  customerOutcome: string;
  researchConnection: string;
}

export interface ScenarioStepDef {
  title: string;
  instruction: string;
  target: string;
  destination: "home" | "my_home" | "ai_companion";
  section?: "services" | "care" | "issues";
  actionLabel?: string;
  expectedActions: WalkthroughActionEvent[];
  productValue: StepProductValue;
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
        expectedActions: ["navigate_my_home"],
        productValue: {
          painPoint:
            "Customers managing multiple home services struggle to recall when each appliance was last serviced or where visit details were saved.",
          whatWeIntroduced:
            "A unified My Home hub bringing Service Memory, Care checklists, and Issue tracking into one destination.",
          howItImproves:
            "Reduces the effort of searching across old booking receipts, chats, or SMS threads by organizing household history in one place.",
          customerOutcome:
            "Faster access to household context whenever an appliance needs attention.",
          researchConnection:
            "Observed corpus includes 324 AC/appliance, 771 home cleaning, 247 repair, and 180 multi-category service records (no live booking integration claimed).",
        },
      },
      {
        title: "Open My Services",
        instruction: "Select the My Services section at the top of My Home.",
        target: "my-home-tab-services",
        destination: "my_home",
        section: "services",
        expectedActions: ["select_section_services"],
        productValue: {
          painPoint:
            "After a technician leaves, customers often lose visibility into which work was performed across different visits.",
          whatWeIntroduced:
            "A centralized Service Memory feed inside My Services showing saved visits chronologically.",
          howItImproves:
            "Improves visibility and continuity across repeat visits so customers can compare past work before booking again.",
          customerOutcome:
            "Clear overview of every saved household service without manual note-keeping.",
          researchConnection:
            "Synthesized problem statement from Discovery Engine: customers using multiple home services need a consolidated service memory for continuity.",
        },
      },
      {
        title: "Select the AC service card",
        instruction:
          "Tap the AC service card to open its full-screen Service Details.",
        target: "service-memory-card",
        destination: "my_home",
        section: "services",
        expectedActions: ["open_service_detail"],
        productValue: {
          painPoint:
            "Generic order titles do not tell a customer which specific appliance was serviced or whether parts were replaced.",
          whatWeIntroduced:
            "Appliance-specific Service Memory cards linking category, provider/brand, date, and warranty status.",
          howItImproves:
            "Lets customers drill straight into the exact appliance record relevant to an upcoming maintenance or repair decision.",
          customerOutcome:
            "Confident appliance-level recall instead of guessing which unit was serviced.",
          researchConnection:
            "324 AC/appliance records in the Discovery Engine highlight recurring seasonal servicing and spare-part visibility needs.",
        },
      },
      {
        title: "Inspect saved service date & details",
        instruction:
          "Tap the highlighted Service Date & Warranty card (or close details) to review saved notes and finish this scenario.",
        target: "service-detail-date",
        destination: "my_home",
        section: "services",
        expectedActions: ["inspect_service_detail"],
        productValue: {
          painPoint:
            "Uncertainty about the last service date, technician remarks, or active warranty window leads to duplicate bookings or missed coverage.",
          whatWeIntroduced:
            "Structured Service Detail view preserving service date, work completed, technician notes, and warranty expiry terms.",
          howItImproves:
            "Eliminates ambiguity around what was done last time and whether an issue still falls under saved warranty terms.",
          customerOutcome:
            "Reduced uncertainty before scheduling follow-up or seasonal maintenance.",
          researchConnection:
            "Warranty, Refunds & Support Loops (935 records) and Add-On Pricing/Spare Parts friction show customers need clear documentation after visits.",
        },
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
        expectedActions: ["navigate_my_home"],
        productValue: {
          painPoint:
            "Home maintenance is often reactive—customers notice an issue only after cooling drops or an appliance breaks down.",
          whatWeIntroduced:
            "Direct navigation to My Home where ongoing care sits right beside completed service history.",
          howItImproves:
            "Connects past service visits to upcoming maintenance so care feels continuous rather than fragmented.",
          customerOutcome:
            "Easier transition from reactive repairs to planned household upkeep.",
          researchConnection:
            "Customer Journey Intelligence maps post-service continuity as a key gap between completed visits and repeat care.",
        },
      },
      {
        title: "Select Care",
        instruction: "Choose the Care tab inside My Home.",
        target: "my-home-tab-care",
        destination: "my_home",
        section: "care",
        expectedActions: ["select_section_care"],
        productValue: {
          painPoint:
            "Customers lack clear post-visit guidance on what to check after a service or when routine upkeep is due.",
          whatWeIntroduced:
            "A dedicated Care workspace combining post-service verification checklists and household reminders.",
          howItImproves:
            "Separates proactive care tasks from active issue complaints, keeping everyday upkeep calm and structured.",
          customerOutcome:
            "Clearer visibility into what needs attention before problems escalate.",
          researchConnection:
            "Service Execution Quality & Completion Gaps (1,371 records) indicate customers benefit from structured post-service verification.",
        },
      },
      {
        title: "Open a maintenance checklist",
        instruction:
          "Tap inside the highlighted Care Checklists card to inspect linked post-service tasks.",
        target: "care-checklist-section",
        destination: "my_home",
        section: "care",
        expectedActions: ["inspect_care_checklist", "toggle_care_task"],
        productValue: {
          painPoint:
            "Unstructured verbal tips from technicians are easy to forget once a visit ends.",
          whatWeIntroduced:
            "Structured Care Checklists linked directly to saved service visits.",
          howItImproves:
            "Turns vague post-service advice into concrete, scannable steps tied to each appliance or service.",
          customerOutcome:
            "Customers know exactly what to verify after a visit without relying on memory.",
          researchConnection:
            "Product rationale grounded in the 1,371 Service Quality records where incomplete work or missed checks drive dissatisfaction.",
        },
      },
      {
        title: "Review the tasks",
        instruction:
          "Tap any checklist task checkbox to toggle completion as you verify post-service care.",
        target: "care-checklist-section",
        destination: "my_home",
        section: "care",
        expectedActions: ["toggle_care_task"],
        productValue: {
          painPoint:
            "Tracking whether follow-up checks (such as filter cleaning or drain inspection) were completed takes unnecessary mental effort.",
          whatWeIntroduced:
            "Interactive, persisted checklist items that track completion state per household.",
          howItImproves:
            "Reduces cognitive load by letting customers check off verified steps and spot remaining tasks immediately.",
          customerOutcome:
            "Higher confidence that post-service checks are genuinely complete.",
          researchConnection:
            "Opportunity #1 (Home Care & Recovery Companion, score 52/55) prioritizes low-friction post-service continuity.",
        },
      },
      {
        title: "Add or inspect a maintenance reminder",
        instruction:
          "Tap + Add Reminder or mark a reminder card to schedule your next check and complete this scenario.",
        target: "care-reminder-section",
        destination: "my_home",
        section: "care",
        expectedActions: ["interact_care_reminder"],
        productValue: {
          painPoint:
            "Without timely reminders, seasonal maintenance like pre-summer AC servicing is easily delayed until peak demand.",
          whatWeIntroduced:
            "User-controlled Next-Need maintenance reminders with target dates and notes.",
          howItImproves:
            "Keeps the customer in control of upcoming maintenance cadence without intrusive push spam.",
          customerOutcome:
            "Timely, predictable home care planned on the customer's own schedule.",
          researchConnection:
            "Product rationale: supports repeat household care planning without claiming automated live dispatch.",
        },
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
        expectedActions: ["navigate_my_home"],
        productValue: {
          painPoint:
            "When something goes wrong after a visit, customers often feel stranded between generic help menus and disconnected chat windows.",
          whatWeIntroduced:
            "A clear entry point inside My Home with an open-issues badge so active problems stay visible.",
          howItImproves:
            "Signals immediately where to go to check or update an ongoing service issue.",
          customerOutcome:
            "Less frustration hunting for where to report or follow up on a problem.",
          researchConnection:
            "Warranty, Refunds & Support Loops (935 records) and App UX / Support Bot Loops are major post-service friction themes.",
        },
      },
      {
        title: "Select Issues",
        instruction: "Choose the Issues tab inside My Home.",
        target: "my-home-tab-issues",
        destination: "my_home",
        section: "issues",
        expectedActions: ["select_section_issues"],
        productValue: {
          painPoint:
            "Mixing active complaints with routine booking history makes it hard to track whether a problem is actually moving toward resolution.",
          whatWeIntroduced:
            "A dedicated Issues view inside My Home isolating post-service recovery items.",
          howItImproves:
            "Gives customers a single, calm place to track all open and resolved issues.",
          customerOutcome:
            "Immediate clarity on open issues and their current resolution state.",
          researchConnection:
            "935 Warranty & Support Loop records show post-service resolution clarity is a primary driver of customer trust.",
        },
      },
      {
        title: "Open the existing issue",
        instruction:
          "Tap the active post-service issue card in the Recovery Tracker to inspect its context.",
        target: "issue-tracker",
        destination: "my_home",
        section: "issues",
        expectedActions: ["inspect_issue_card"],
        productValue: {
          painPoint:
            "Customers repeatedly complain about having to re-explain the same service problem from scratch across support handoffs.",
          whatWeIntroduced:
            "Persistent Issue cards linked directly to the underlying Service Memory record and notes.",
          howItImproves:
            "Retains full service and problem context in one card so continuity is never lost.",
          customerOutcome:
            "No repeated explanations—the problem history stays attached to the service.",
          researchConnection:
            "Grounded in App UX & Support Bot Loops theme where repeated context loss drives customer churn.",
        },
      },
      {
        title: "Review the recovery stages",
        instruction:
          "Tap the 5-stage progress bar (Reported → Details → Action → Follow-up → Resolved) to review status.",
        target: "issue-stages",
        destination: "my_home",
        section: "issues",
        expectedActions: ["inspect_issue_stages"],
        productValue: {
          painPoint:
            "Opaque ticket statuses leave customers wondering whether anything is happening or what step comes next.",
          whatWeIntroduced:
            "A transparent 5-stage Recovery Tracker: Reported, Details, Action, Follow-up, and Resolved.",
          howItImproves:
            "Replaces vague 'in progress' labels with visible stage-by-stage progress.",
          customerOutcome:
            "Reduced anxiety and clearer expectations during issue resolution.",
          researchConnection:
            "Directly addresses Post-Service Recovery stage friction identified in Customer Journey Intelligence.",
        },
      },
      {
        title: "Report or update an issue",
        instruction:
          "Tap Report Issue or Add follow-up update to record status changes locally and finish this scenario.",
        target: "issue-report-btn",
        destination: "my_home",
        section: "issues",
        expectedActions: ["open_or_submit_issue"],
        productValue: {
          painPoint:
            "Customers lack a structured way to log follow-up observations or reopen an issue if a fix did not hold.",
          whatWeIntroduced:
            "Structured issue reporting and local follow-up update controls tied to saved services.",
          howItImproves:
            "Maintains an auditable timeline of updates during recovery without losing prior notes.",
          customerOutcome:
            "Customers stay in control of documenting follow-ups until the issue is genuinely resolved.",
          researchConnection:
            "Product rationale informed by Warranty & Support Loops (935 records); prototype persists locally without live UC dispatch.",
        },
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
        expectedActions: ["navigate_ai_companion"],
        productValue: {
          painPoint:
            "Navigating multiple screens and filters to answer a simple household question takes unnecessary effort.",
          whatWeIntroduced:
            "A one-tap AI Companion destination designed specifically for household service recall.",
          howItImproves:
            "Gives customers a conversational shortcut across their saved service dates, warranties, and reminders.",
          customerOutcome:
            "Faster answers with less screen-hopping.",
          researchConnection:
            "Product rationale: reduces navigation friction identified in App UX & Support themes.",
        },
      },
      {
        title: "Select or enter the question",
        instruction:
          'Tap the suggested chip "When was my AC last serviced?" or type a question in the composer below.',
        target: "ai-suggested-chips",
        destination: "ai_companion",
        actionLabel: 'Try: "When was my AC last serviced?"',
        expectedActions: ["type_ai_question", "select_ai_chip_and_ask"],
        productValue: {
          painPoint:
            "Customers may not know how to phrase queries or which data fields are searchable.",
          whatWeIntroduced:
            "Suggested natural-language chips alongside an open text composer supporting everyday terms like 'AC' or 'RO'.",
          howItImproves:
            "Eliminates blank-page friction and demonstrates how ordinary household questions work immediately.",
          customerOutcome:
            "Effortless question entry using natural everyday language.",
          researchConnection:
            "App UX & Support Bot Loops feedback highlights frustration with rigid, unhelpful scripted chatbots.",
        },
      },
      {
        title: "Submit the question",
        instruction:
          "Send the question using the Send button in the composer at the bottom.",
        target: "ai-composer",
        destination: "ai_companion",
        expectedActions: ["submit_ai_question", "select_ai_chip_and_ask"],
        productValue: {
          painPoint:
            "Generic support bots often respond with canned links instead of checking the customer's actual household context.",
          whatWeIntroduced:
            "Deterministic + grounded retrieval over the household's persisted Service Memory records.",
          howItImproves:
            "Queries only the saved household records rather than guessing from generic templates.",
          customerOutcome:
            "Answers tailored specifically to the customer's own home and service history.",
          researchConnection:
            "Designed to avoid the ungrounded bot-loop failures surfaced in the Discovery Engine corpus.",
        },
      },
      {
        title: "Review the answer",
        instruction:
          "Tap the grounded answer card in the thread to review it (the AI abstains if details are missing).",
        target: "ai-chat-thread",
        destination: "ai_companion",
        expectedActions: ["review_ai_answer", "expand_ai_citation"],
        productValue: {
          painPoint:
            "AI assistants that hallucinate dates or warranty coverage erode customer trust quickly.",
          whatWeIntroduced:
            "Strict grounding with explicit abstention when saved household records lack the requested detail.",
          howItImproves:
            "Ensures customers only receive verifiable facts from their saved history—never invented claims.",
          customerOutcome:
            "Dependable, honest responses you can act on safely.",
          researchConnection:
            "Reflects the Discovery Engine's core epistemic principle: abstain rather than fabricate.",
        },
      },
      {
        title: "Inspect the source citation",
        instruction:
          "Tap the expandable source citation card beneath the answer to verify the saved record and complete this scenario.",
        target: "ai-chat-thread",
        destination: "ai_companion",
        expectedActions: ["expand_ai_citation"],
        productValue: {
          painPoint:
            "Answers without provenance force customers to double-check manually or doubt whether the AI is right.",
          whatWeIntroduced:
            "Expandable source citation chips beneath every grounded answer showing the exact saved record and date.",
          howItImproves:
            "Makes AI reasoning transparent and verifiable in one tap.",
          customerOutcome:
            "High trust and confidence backed by visible household evidence.",
          researchConnection:
            "Mirrors the EvidenceSpan citation architecture used throughout the Discovery Engine.",
        },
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
  scenarioCompleted?: boolean;
  onSelectScenario: (id: ScenarioId) => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onNextScenario?: () => void;
  onResetScenario: () => void;
  onExit: () => void;
  onTryAiQuestion: () => void;
}

export function ScenarioWalkthroughPanel({
  variant,
  scenarioId,
  scenarioStep,
  scenarioCompleted = false,
  onSelectScenario,
  onNextStep,
  onPrevStep,
  onNextScenario,
  onResetScenario,
  onExit,
  onTryAiQuestion,
}: ScenarioPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<"steps" | "value">("steps");

  const scenario =
    GUIDED_SCENARIOS.find((s) => s.id === scenarioId) ?? GUIDED_SCENARIOS[0];
  const total = scenario.steps.length;
  const currentStep =
    scenario.steps[Math.min(total - 1, Math.max(0, scenarioStep - 1))];
  const scenarioIdx = GUIDED_SCENARIOS.findIndex((s) => s.id === scenario.id);
  const hasNextScenario =
    scenarioIdx >= 0 && scenarioIdx < GUIDED_SCENARIOS.length - 1;

  useEffect(() => {
    if (!currentStep?.target || scenarioCompleted) return;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(
        `[data-tour-target="${currentStep.target}"]`
      );
      if (el && typeof (el as HTMLElement).scrollIntoView === "function") {
        (el as HTMLElement).scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }
    }, 100);
    return () => window.clearTimeout(timer);
  }, [scenarioId, scenarioStep, scenarioCompleted, currentStep?.target]);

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
                  {scenarioCompleted
                    ? "Scenario Complete"
                    : `Step ${scenarioStep} of ${total} · Auto-advances on action`}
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

              {/* Mobile Tabs: Steps vs Why This Feature Matters */}
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setMobileTab("steps")}
                  className={`py-1 px-2 rounded-lg transition-colors ${
                    mobileTab === "steps"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Guided Step
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab("value")}
                  className={`py-1 px-2 rounded-lg transition-colors inline-flex items-center justify-center gap-1 ${
                    mobileTab === "value"
                      ? "bg-white text-indigo-700 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  <Lightbulb className="w-3 h-3" />
                  Why This Matters
                </button>
              </div>

              {mobileTab === "value" ? (
                <div className="max-h-48 overflow-y-auto pr-1">
                  <ProductValueContent value={currentStep.productValue} compact />
                </div>
              ) : scenarioCompleted ? (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    Completed: {scenario.title}
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    You completed every action in this scenario. Continue to the next scenario or explore freely.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    {hasNextScenario && onNextScenario && (
                      <button
                        type="button"
                        onClick={onNextScenario}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Next Scenario →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onResetScenario}
                      className="py-1.5 px-3 rounded-xl border border-emerald-300 text-emerald-900 text-xs font-semibold"
                    >
                      Replay
                    </button>
                  </div>
                </div>
              ) : (
                <>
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
                    <div className="font-bold text-slate-900">
                      {currentStep.title}
                    </div>
                    <p className="text-slate-600 leading-snug">
                      {currentStep.instruction}
                    </p>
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
                        Skip / Next
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onNextStep}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold min-h-[34px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Finish
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // Desktop Left-Side Scenario Panel
  return (
    <aside
      aria-label="Home Care Companion Guided Scenarios"
      className="hidden lg:flex w-[310px] xl:w-[345px] max-h-[min(844px,calc(100dvh-2.5rem))] bg-white/95 backdrop-blur rounded-3xl border border-white/15 shadow-2xl p-5 flex-col gap-3.5 text-slate-900 overflow-y-auto shrink-0"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-700">
            <Compass className="w-3.5 h-3.5" />
            Guided Experience
          </div>
          <h2 className="text-base font-bold tracking-tight text-slate-900 mt-0.5">
            Home Care Companion
          </h2>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Complete each action in the phone preview to advance automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-2.5 py-1 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0"
        >
          Exit
        </button>
      </div>

      {/* 4-Scenario Selector */}
      <div className="grid grid-cols-2 gap-1.5">
        {GUIDED_SCENARIOS.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => onSelectScenario(sc.id)}
              className={`text-left p-2 rounded-2xl border text-xs transition-all ${
                active
                  ? "bg-purple-50 border-purple-300 text-purple-950 shadow-2xs"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <div className="font-bold truncate text-[11px]">{sc.shortTitle}</div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                {sc.steps.length} steps
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Scenario Details & Progress */}
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900">{scenario.title}</h3>
          <span className="text-[11px] font-bold text-purple-700 shrink-0">
            {scenarioCompleted
              ? "Complete"
              : `Step ${scenarioStep} of ${total}`}
          </span>
        </div>
        <p className="text-[11px] text-slate-600">{scenario.purpose}</p>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
        >
          {scenario.steps.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                scenarioCompleted || idx + 1 <= scenarioStep
                  ? "bg-purple-600"
                  : "bg-slate-200"
              }`}
            />
          ))}
        </div>
        {scenario.disclaimer && (
          <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] text-amber-950">
            {scenario.disclaimer}
          </div>
        )}
      </div>

      {scenarioCompleted && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            Scenario Complete
          </div>
          <p className="text-[11px] text-emerald-800 leading-relaxed">
            All {total} actions in &ldquo;{scenario.title}&rdquo; were completed.
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            {hasNextScenario && onNextScenario && (
              <button
                type="button"
                onClick={onNextScenario}
                className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                Next Scenario →
              </button>
            )}
            <button
              type="button"
              onClick={onResetScenario}
              className="py-1.5 px-3 rounded-xl border border-emerald-300 bg-white text-emerald-900 text-xs font-semibold hover:bg-emerald-100"
            >
              Replay
            </button>
          </div>
        </div>
      )}

      {/* Numbered Steps List */}
      <ol className="space-y-1.5 flex-1">
        {scenario.steps.map((st, idx) => {
          const stepNum = idx + 1;
          const isCurrent = !scenarioCompleted && stepNum === scenarioStep;
          const isDone = scenarioCompleted || stepNum < scenarioStep;
          return (
            <li
              key={st.title}
              className={`p-2.5 rounded-2xl border text-xs transition-all ${
                isCurrent
                  ? "bg-white border-purple-400 ring-2 ring-purple-100 shadow-xs"
                  : isDone
                    ? "bg-emerald-50/40 border-emerald-200 text-slate-700"
                    : "bg-white/60 border-slate-200 text-slate-500"
              }`}
            >
              <div className="flex items-start gap-2">
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                    isCurrent
                      ? "bg-purple-700 text-white"
                      : isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isDone ? "✓" : stepNum}
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-slate-900 text-[11px]">
                    {st.title}
                  </div>
                  {isCurrent && (
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {st.instruction}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {!scenarioCompleted && currentStep.actionLabel && (
        <button
          type="button"
          onClick={onTryAiQuestion}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-semibold hover:bg-purple-100"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {currentStep.actionLabel}
        </button>
      )}

      {/* Manual Fallback Controls */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onResetScenario}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevStep}
            disabled={scenarioStep === 1 && !scenarioCompleted}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          {scenarioCompleted ? (
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={onNextStep}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
            >
              {scenarioStep < total ? "Skip" : "Finish"}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

function ProductValueContent({
  value,
  compact = false,
}: {
  value: StepProductValue;
  compact?: boolean;
}) {
  const blocks = [
    {
      label: "Customer Pain Point",
      text: value.painPoint,
      icon: AlertTriangle,
      tone: "bg-amber-50/80 border-amber-200 text-amber-950",
      iconColor: "text-amber-700",
    },
    {
      label: "What We Introduced",
      text: value.whatWeIntroduced,
      icon: Layers,
      tone: "bg-indigo-50/80 border-indigo-200 text-indigo-950",
      iconColor: "text-indigo-700",
    },
    {
      label: "How It Improves the Experience",
      text: value.howItImproves,
      icon: Sparkles,
      tone: "bg-purple-50/80 border-purple-200 text-purple-950",
      iconColor: "text-purple-700",
    },
    {
      label: "Customer Outcome",
      text: value.customerOutcome,
      icon: TrendingUp,
      tone: "bg-emerald-50/80 border-emerald-200 text-emerald-950",
      iconColor: "text-emerald-700",
    },
    {
      label: "Research Connection",
      text: value.researchConnection,
      icon: BookOpen,
      tone: "bg-slate-50 border-slate-200 text-slate-800",
      iconColor: "text-slate-600",
    },
  ];

  return (
    <div className={compact ? "space-y-2" : "space-y-2.5"}>
      {blocks.map((b) => {
        const Icon = b.icon;
        return (
          <div
            key={b.label}
            className={`rounded-2xl border transition-all duration-200 ${b.tone} ${
              compact ? "p-2.5" : "p-3"
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mb-1">
              <Icon className={`w-3.5 h-3.5 shrink-0 ${b.iconColor}`} />
              <span>{b.label}</span>
            </div>
            <p className="text-[11px] leading-relaxed">{b.text}</p>
          </div>
        );
      })}
    </div>
  );
}

export function ProductValuePanel({
  scenarioId,
  scenarioStep,
}: {
  scenarioId: ScenarioId;
  scenarioStep: number;
}) {
  const scenario =
    GUIDED_SCENARIOS.find((s) => s.id === scenarioId) ?? GUIDED_SCENARIOS[0];
  const total = scenario.steps.length;
  const currentStep =
    scenario.steps[Math.min(total - 1, Math.max(0, scenarioStep - 1))];

  return (
    <aside
      aria-label="Why This Feature Matters"
      className="hidden lg:flex w-[310px] xl:w-[345px] max-h-[min(844px,calc(100dvh-2.5rem))] bg-white/95 backdrop-blur rounded-3xl border border-white/15 shadow-2xl p-5 flex-col gap-3.5 text-slate-900 overflow-y-auto shrink-0"
    >
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
          <Lightbulb className="w-3.5 h-3.5" />
          Product Value
        </div>
        <h2 className="text-base font-bold tracking-tight text-slate-900">
          Why This Feature Matters
        </h2>
        <div className="text-[11px] text-slate-600">
          <span className="font-semibold text-slate-800">
            Step {scenarioStep} of {total}:
          </span>{" "}
          {currentStep.title}
        </div>
      </div>

      <ProductValueContent value={currentStep.productValue} />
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
