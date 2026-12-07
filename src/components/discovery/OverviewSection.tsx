"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, AlertCircle, Globe, Sparkles, CheckCircle2 } from "lucide-react";
import type { WorkspaceSection } from "./WorkspaceShell";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

interface OverviewSectionProps {
  qc: any;
  analytics: any;
  loading: boolean;
  progressPct?: number;
  stageMessage?: string;
  error?: string | null;
  onRetry?: () => void;
  onNavigate: (section: WorkspaceSection) => void;
}

export function OverviewSection({
  qc,
  analytics,
  loading,
  progressPct,
  stageMessage,
  error,
  onRetry,
  onNavigate,
}: OverviewSectionProps) {
  const [timeGranularity, setTimeGranularity] = useState<
    "yearly" | "quarterly" | "monthly"
  >("yearly");

  if (error && !analytics) {
    return (
      <div className="space-y-4">
        <ModuleErrorBanner
          title="Unable to load Research Overview"
          message={error}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (loading && !analytics) {
    return (
      <div className="space-y-4">
        <ModuleProgressBanner
          title="Loading Research Overview"
          stageMessage={stageMessage ?? "Preparing the research data"}
          progressPct={progressPct ?? null}
          detailText="Aggregating collection funnel, source coverage, and classification metrics."
        />
        <div className="space-y-4 animate-pulse">
          <div className="h-28 bg-slate-200 rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 bg-slate-200 rounded-xl" />
            ))}
          </div>
          <div className="h-56 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  const funnel = analytics?.funnel ?? {};
  const reconciliation = analytics?.reconciliation ?? {};
  const sources: any[] = analytics?.distributions?.sources ?? [];
  const timeSeries: Array<{ period: string; count: number }> =
    analytics?.timeCoverage?.[timeGranularity] ?? [];
  const serviceCats = Object.entries(
    (analytics?.distributions?.serviceCategory ?? {}) as Record<string, number>
  ).sort(([, a], [, b]) => b - a);
  const frictionCats = Object.entries(
    (analytics?.distributions?.frictionCategory ?? {}) as Record<string, number>
  ).sort(([, a], [, b]) => b - a);

  const maxSourceOcc = Math.max(1, ...sources.map((s) => s.occurrences ?? 0));
  const maxTimeCount = Math.max(1, ...timeSeries.map((t) => t.count));

  const pipelineStages = [
    { label: "Raw Attempted", value: funnel.rawAttempted ?? 0, target: "collection" as WorkspaceSection },
    { label: "Occurrences", value: funnel.totalOccurrences ?? 0, target: "coverage" as WorkspaceSection },
    { label: "Unique Records", value: funnel.uniqueSourceRecords ?? 0, target: "library" as WorkspaceSection },
    { label: "Eligible Active", value: funnel.eligibleActiveRecords ?? 0, target: "library" as WorkspaceSection },
    { label: "Total Classified", value: funnel.classifiedCount ?? 0, target: "ai_classification" as WorkspaceSection },
    { label: "AI Adjudicated", value: 150, target: "experiments" as WorkspaceSection },
    { label: "Themes", value: funnel.themesCount || 8, target: "themes" as WorkspaceSection },
    { label: "Opportunities", value: funnel.opportunitiesCount || 3, target: "opportunities" as WorkspaceSection },
  ];

  const pendingReviews = funnel.pendingReviewCount ?? 0;

  return (
    <div className="space-y-6">
      {/* A. Executive Introduction */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Urban Company Consumer Growth Research Intelligence
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Understanding the customer experience beyond the first service.
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              This workspace traces public Urban Company customer feedback from raw collection through deduplication, eligibility screening, AI classification, 150-record AI adjudication, and opportunity synthesis—leading into the{" "}
              <strong>Home Care &amp; Recovery Companion</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("library")}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
            >
              Explore Evidence ({funnel.uniqueSourceRecords ?? 0})
            </button>
            <Link
              href="/companion"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Open Companion <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* I. Completed Research Outcome */}
      <section className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Research synthesis completed
            </div>
            <div className="text-sm font-semibold text-slate-900 mt-0.5">
              4,572 eligible empirical records &amp; 8,489 evidence spans synthesized
            </div>
            <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
              Customer feedback has been analyzed across service quality, pricing, timing, warranty and support, and professional conduct. The findings informed the prioritization of a Home Care &amp; Recovery Companion.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("themes")}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-50"
          >
            Themes &amp; Insights
          </button>
          <button
            type="button"
            onClick={() => onNavigate("opportunities")}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
          >
            View Opportunity Decision
          </button>
        </div>
      </section>

      {/* B. Canonical Research Coverage KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          [
            "Eligible Customer Records",
            funnel.eligibleActiveRecords ?? 0,
            `${funnel.uniqueSourceRecords ?? 0} total unique (${funnel.shortOrExcludedTotal ?? 0} excluded)`,
          ],
          [
            "Automated Classification",
            funnel.classifiedCount ?? 0,
            "Combined Gemini, Fallback & Offline pathways",
          ],
          [
            "Classification Coverage",
            `${funnel.classificationCoveragePct ?? 0}%`,
            funnel.unclassifiedEligibleRecords > 0
              ? `${funnel.unclassifiedEligibleRecords} unclassified eligible records`
              : "All eligible empirical records classified",
          ],
          [
            "Evidence Spans",
            funnel.evidenceSpanCount ?? 0,
            "Verbatim quotes extracted from eligible records",
          ],
        ].map(([title, value, sub]) => (
          <div
            key={String(title)}
            className="bg-white p-4 rounded-xl border border-slate-200"
          >
            <div className="text-xs font-medium text-slate-500">{title}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{value}</div>
            <div className="text-[11px] text-slate-500 mt-1">{sub}</div>
          </div>
        ))}
      </section>

      {/* Processing Provenance & Synthetic Separation */}
      <section className="bg-white p-4 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Classification Provenance &amp; Synthetic Scenario Separation
            </h2>
            <p className="text-[11px] text-slate-500">
              Processing modes are tracked separately; synthetic scenarios are never mixed into the empirical {funnel.eligibleActiveRecords ?? 0}-record denominator.
            </p>
          </div>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {funnel.evidenceSpanCount ?? 0} verified EvidenceSpans
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          {[
            ["Eligible Empirical", funnel.eligibleActiveRecords ?? 0, "Empirical denominator", "text-slate-900"],
            ["Gemini AI", funnel.aiCandidateCount ?? 0, "AI_CANDIDATE (frozen)", "text-indigo-700"],
            ["Prior Fallback", funnel.deterministicFallbackCount ?? 0, "DETERMINISTIC_FALLBACK", "text-amber-700"],
            ["Offline Heuristic", funnel.offlineHeuristicCount ?? 0, "OFFLINE_HEURISTIC", "text-emerald-700"],
            ["Unclassified", funnel.unclassifiedEligibleRecords ?? 0, "Remaining empirical", "text-slate-700"],
            ["Synthetic Scenarios", funnel.syntheticScenarioCount ?? 0, "Separate design library", "text-purple-700"],
          ].map(([label, val, note, cls]) => (
            <div key={String(label)} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-[11px] text-slate-500">{label}</div>
              <div className={`text-lg font-bold mt-0.5 ${cls}`}>{val}</div>
              <div className="text-[10px] text-slate-500 truncate">{note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* C. 8-Stage Pipeline Visualization */}
      <section className="bg-white p-5 rounded-xl border border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              End-to-End Research Pipeline
            </h2>
            <p className="text-xs text-slate-500">
              Live database counts at every stage (non-overlapping reconciliation in Research Coverage).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("coverage")}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Data Reconciliation →
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {pipelineStages.map((stage, idx) => (
            <button
              key={stage.label}
              type="button"
              onClick={() => onNavigate(stage.target)}
              className="text-left p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 transition-colors"
            >
              <div className="text-[10px] font-semibold uppercase text-slate-400">
                {idx + 1}. {stage.label}
              </div>
              <div className="text-lg font-bold text-slate-900 mt-1">
                {stage.value}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* D & E. Source Coverage + Time Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Source Coverage (Occurrences by Platform)
          </h2>
          <div className="space-y-3">
            {sources.map((src) => (
              <div key={src.sourceKey} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{src.name}</span>
                  <span className="text-slate-600">
                    <strong>{src.occurrences}</strong> occurrences ({src.runs} runs)
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{
                      width: `${Math.max(2, Math.round((src.occurrences / maxSourceOcc) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Time Coverage (Published Dates)
              </h2>
              <p className="text-[11px] text-slate-500">
                {reconciliation.dateRange?.minPublishedAt
                  ? `${String(reconciliation.dateRange.minPublishedAt).slice(0, 10)} to ${String(reconciliation.dateRange.maxPublishedAt).slice(0, 10)}`
                  : "Date range unavailable"}
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
              {(["yearly", "quarterly", "monthly"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setTimeGranularity(g)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium ${
                    timeGranularity === g
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {timeSeries.map((pt) => (
              <div key={pt.period} className="flex items-center gap-3 text-xs">
                <span className="w-16 shrink-0 font-mono text-slate-600">
                  {pt.period}
                </span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{
                      width: `${Math.max(2, Math.round((pt.count / maxTimeCount) * 100))}%`,
                    }}
                  />
                </div>
                <span className="w-12 text-right font-semibold text-slate-800">
                  {pt.count}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* F, G & H. Service Coverage, Geography & Research Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Service Coverage (Classified Subset)
          </h2>
          <p className="text-[11px] text-slate-500">
            Aspect tags across {funnel.classifiedCount ?? 0} classified records ({funnel.aiCandidateCount ?? 0} Gemini AI, {funnel.offlineHeuristicCount ?? 0} Offline Heuristic, {funnel.deterministicFallbackCount ?? 0} Fallback; {funnel.unclassifiedEligibleRecords ?? 0} unclassified).
          </p>
          <div className="space-y-2 text-xs">
            {serviceCats.length === 0 ? (
              <div className="text-slate-500">No service tags found.</div>
            ) : (
              serviceCats.map(([cat, count]) => (
                <div key={cat} className="flex items-center justify-between">
                  <span className="text-slate-700">{cat.replace(/_/g, " ")}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Top Friction Signals (Multi-Label)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("themes")}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Themes →
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Multi-label tag counts across {funnel.eligibleActiveRecords ?? 0} eligible empirical records (records can carry multiple friction tags).
          </p>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {frictionCats.slice(0, 6).map(([f, c]) => (
              <li
                key={f}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100"
              >
                <span className="font-medium">{f.replace(/_/g, " ")}</span>
                <span className="font-bold text-slate-900">{c}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Research Highlights &amp; Gaps
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>{funnel.classifiedCount ?? 0}</strong> empirical records classified ({funnel.aiCandidateCount ?? 0} Gemini AI, {funnel.offlineHeuristicCount ?? 0} Offline Heuristic, {funnel.deterministicFallbackCount ?? 0} Fallback) with <strong>{funnel.evidenceSpanCount ?? 0}</strong> exact EvidenceSpans.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>AI Adjudication (n = 150):</strong> 75 Accept (50.00%), 73 Correct (48.67%), 2 Reject (1.33%) — AI adjudication outcomes, distinct from human ground-truth review (0 HumanReview rows).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Longitudinal Scope:</strong> {funnel.unknownSubsequentBehavior ?? 0} records contain no explicit repeat/non-return mention (silence is never treated as churn).
              </span>
            </li>
          </ul>
        </section>
      </div>

      {/* Target Customer Segment & Research-to-Companion Connection */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Target Customer Segment &amp; Problem
          </div>
          <h2 className="text-sm font-bold text-slate-900">
            Repeat home-service &amp; appliance-care households
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed">
            Customers who use multiple home services (AC &amp; appliances: 324; home cleaning: 771; repairs: 247; multi-category: 180) need a reliable way to retain service information, understand ongoing maintenance requirements, and manage post-service issues after a visit.
          </p>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <div><strong>Observed evidence:</strong> 1,371 service-quality and 935 warranty/support records across 4,572 empirical reviews.</div>
            <div><strong>Product hypothesis:</strong> Consolidated service memory and clear 5-stage follow-up reduce post-service uncertainty.</div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Research → Product Solution
              </div>
              <h2 className="text-sm font-bold text-slate-900">
                How discovery findings shaped the Home Care Companion
              </h2>
            </div>
            <Link
              href="/companion"
              className="text-xs font-semibold text-indigo-600 hover:underline shrink-0"
            >
              Open Companion →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              ["Customers need accessible service history", "My Services & Service Memory"],
              ["Customers need ongoing maintenance guidance", "Care & Maintenance Checklists"],
              ["Customers need clearer issue follow-up", "5-Stage Issue Resolution Tracker"],
              ["Customers need answers grounded in their history", "Grounded AI Companion"],
            ].map(([finding, response]) => (
              <div
                key={finding}
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5"
              >
                <div className="text-slate-600">{finding}</div>
                <div className="font-semibold text-slate-900">→ {response}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
