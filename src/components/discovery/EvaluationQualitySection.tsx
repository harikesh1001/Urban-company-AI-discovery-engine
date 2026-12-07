"use client";

import React, { useState } from "react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

interface EvaluationQualitySectionProps {
  qc: any;
  analytics?: any;
  evaluation: any;
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  readOnlyMode?: boolean;
  onAction?: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
  onRefresh?: () => void;
}

export function EvaluationQualitySection({
  qc,
  analytics,
  evaluation,
  loading,
  error,
  onRetry,
  readOnlyMode = true,
  onAction,
  onRefresh,
}: EvaluationQualitySectionProps) {
  const [sourceRecordId, setSourceRecordId] = useState("");
  const [annotatorName, setAnnotatorName] = useState("Lead PM Researcher");
  const [secondAnnotatorName, setSecondAnnotatorName] = useState("");
  const [expectedRelationshipType, setExpectedRelationshipType] = useState(
    "UC_SERVICE_EXPERIENCE_REPORTED"
  );
  const [expectedRepeatBehavior, setExpectedRepeatBehavior] = useState(
    "NO_REPEAT_INFORMATION"
  );
  const [expectedFrictionCategory, setExpectedFrictionCategory] =
    useState("SERVICE_QUALITY");
  const [difficultyTier, setDifficultyTier] = useState<
    "STRAIGHTFORWARD" | "AMBIGUOUS" | "HARD_COUNTER_EXAMPLE"
  >("STRAIGHTFORWARD");
  const [adjudicationNotes, setAdjudicationNotes] = useState("");

  if (error && !evaluation) {
    return (
      <div className="space-y-4">
        <ModuleErrorBanner
          title="Unable to load Data Quality & Evaluation"
          message={error}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (loading && !evaluation) {
    return (
      <div className="space-y-4">
        <ModuleProgressBanner
          title="Loading Data Quality & Evaluation"
          stageMessage="Retrieving adjudication sample and evaluation metrics"
          detailText="Compiling classification coverage, fallback rate, and evaluation run history."
        />
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-slate-200 rounded-xl" />
          <div className="h-44 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  const goldenSetCount = evaluation?.goldenSetCount ?? 0;
  const evalRuns: any[] = evaluation?.evaluationRuns ?? [];
  const aiLogs: any[] = evaluation?.aiInteractionLogs ?? [];
  const funnel = analytics?.funnel ?? {};
  const totalClassifications = qc?.totalClassifications ?? funnel.classifiedCount ?? 0;
  const fallbackCount = qc?.fallbackCount ?? 0;
  const fallbackRatePct =
    totalClassifications > 0
      ? Number(((fallbackCount / totalClassifications) * 100).toFixed(2))
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Research Methodology &amp; Evaluation
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Classification methodology, 150-record AI adjudication sample, opportunity sensitivity analysis, and explicit scope limitations.
        </p>
      </div>

      {/* Completed Methodology & Evaluation KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Classification Coverage</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {funnel.classificationCoveragePct ?? 100}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {totalClassifications} / {funnel.eligibleActiveRecords ?? 0} eligible
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">AI Adjudication Sample</div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">150</div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            75 Accept · 73 Correct · 2 Reject
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Fallback Rate</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {fallbackRatePct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {fallbackCount} / {totalClassifications} classifications
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Evidence Spans</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {funnel.evidenceSpanCount ?? 8489}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            12 synthetic scenarios excluded
          </div>
        </div>
      </section>

      {/* 150-Record AI Adjudication & Provenance Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            150-Record AI Adjudication Sample (AIReview)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            150-record AI adjudication sample used to examine classification consistency and correction patterns across Gemini (50), Fallback (25), and Offline Heuristic (75) records.
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Accept", "75", "50.00%"],
              ["Correct", "73", "48.67%"],
              ["Reject", "2", "1.33%"],
            ].map(([label, count, pct]) => (
              <div
                key={label}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div className="text-[11px] text-slate-500">{label}</div>
                <div className="text-lg font-bold text-slate-900">{count}</div>
                <div className="text-[11px] text-slate-600">{pct}</div>
              </div>
            ))}
          </div>
          <div className="text-[11px] text-slate-500">
            Insufficient evidence: 0 (0.00%). Note: These are AI adjudication outcomes (<code>antigravity-ai-adjudicator-v1.0.0</code>), not human-ground-truth accuracy or customer validation.
          </div>
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Classification Provenance &amp; Research Limitations
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
            <li>
              <strong>Automated classification pathways:</strong> {funnel.aiCandidateCount ?? 640} Gemini AI, {funnel.deterministicFallbackCount ?? 89} Deterministic Fallback, and {funnel.offlineHeuristicCount ?? 3843} Offline Heuristic (<code>v2.2.0</code>), totaling {totalClassifications} eligible records.
            </li>
            <li>
              <strong>Human review status:</strong> {funnel.humanReviewedCount ?? 0} HumanReview rows and {goldenSetCount} GoldenSetRecord rows are persisted; Precision/Recall/Macro-F1 against human ground truth are not claimed.
            </li>
            <li>
              <strong>Geographic &amp; longitudinal limits:</strong> Storefront/city metadata is unavailable across Play/App Store occurrences, and {funnel.unknownSubsequentBehavior ?? 4256} records contain no explicit repeat/non-return mention.
            </li>
            <li>
              <strong>Technical verification:</strong> 121 unit tests across 20 test files verify schema isolation, retrieval abstention, and metric aggregation; live customer usability testing has not yet been run.
            </li>
          </ul>
        </section>
      </div>

      {/* Authorized Human Golden Set Annotation Form */}
      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Human Golden Set Annotation &amp; Benchmark Run
            </h2>
            <p className="text-xs text-slate-500">
              {readOnlyMode
                ? "Disabled in Read-Only Public Mode. Authorized admin mode is required to persist Golden Set annotations."
                : "Record independent human ground truth separately from AI predictions."}
            </p>
          </div>
          {!readOnlyMode && onAction && (
            <button
              type="button"
              onClick={async () => {
                const ok = await onAction(
                  () =>
                    fetch("/api/evaluation", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "RUN_EVALUATION",
                        datasetScope: "GENUINE_PUBLIC_GOLD_SET",
                      }),
                    }),
                  "Executed Golden Set evaluation run."
                );
                if (ok && onRefresh) onRefresh();
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
            >
              Run Golden Set Evaluation
            </button>
          )}
        </div>

        {!readOnlyMode && onAction && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await onAction(
                () =>
                  fetch("/api/evaluation", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      action: "ANNOTATE",
                      sourceRecordId,
                      annotatorName,
                      secondAnnotatorName: secondAnnotatorName || undefined,
                      expectedRelationshipType,
                      expectedRepeatBehavior,
                      expectedFrictionCategory,
                      difficultyTier,
                      adjudicationNotes: adjudicationNotes || undefined,
                    }),
                  }),
                "Saved human Golden Set annotation."
              );
              if (ok) {
                setSourceRecordId("");
                setAdjudicationNotes("");
                if (onRefresh) onRefresh();
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2"
          >
            <input
              type="text"
              required
              value={sourceRecordId}
              onChange={(e) => setSourceRecordId(e.target.value)}
              placeholder="SourceRecord ID"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              value={annotatorName}
              onChange={(e) => setAnnotatorName(e.target.value)}
              placeholder="Primary Annotator"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={secondAnnotatorName}
              onChange={(e) => setSecondAnnotatorName(e.target.value)}
              placeholder="Second Annotator (optional)"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <select
              value={expectedFrictionCategory}
              onChange={(e) => setExpectedFrictionCategory(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="SERVICE_QUALITY">SERVICE_QUALITY</option>
              <option value="PRICING_SURCHARGES">PRICING_SURCHARGES</option>
              <option value="WARRANTY_SUPPORT">WARRANTY_SUPPORT</option>
              <option value="TIMING_DELAYS">TIMING_DELAYS</option>
              <option value="PROFESSIONAL_CONDUCT">PROFESSIONAL_CONDUCT</option>
              <option value="APP_UX">APP_UX</option>
              <option value="NONE_OR_PRAISE">NONE_OR_PRAISE</option>
            </select>
            <select
              value={expectedRepeatBehavior}
              onChange={(e) => setExpectedRepeatBehavior(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="NO_REPEAT_INFORMATION">NO_REPEAT_INFORMATION</option>
              <option value="REPEAT_BOOKING_EXPLICITLY_REPORTED">REPEAT_BOOKING_EXPLICITLY_REPORTED</option>
              <option value="EXPLICIT_NON_RETURN_REPORTED">EXPLICIT_NON_RETURN_REPORTED</option>
              <option value="ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED">ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED</option>
            </select>
            <select
              value={difficultyTier}
              onChange={(e) =>
                setDifficultyTier(
                  e.target.value as
                    | "STRAIGHTFORWARD"
                    | "AMBIGUOUS"
                    | "HARD_COUNTER_EXAMPLE"
                )
              }
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="STRAIGHTFORWARD">STRAIGHTFORWARD</option>
              <option value="AMBIGUOUS">AMBIGUOUS</option>
              <option value="HARD_COUNTER_EXAMPLE">HARD_COUNTER_EXAMPLE</option>
            </select>
            <input
              type="text"
              value={adjudicationNotes}
              onChange={(e) => setAdjudicationNotes(e.target.value)}
              placeholder="Adjudication notes / disagreement resolution"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg sm:col-span-2"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Save Golden Annotation
            </button>
          </form>
        )}
      </section>

      {/* AI Interaction Logs */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent AI Interaction Audit Logs
          </h2>
          <span className="text-xs text-slate-500">
            Latest {aiLogs.length} logged calls
          </span>
        </div>
        {aiLogs.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No AI interaction logs recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Prompt Type</th>
                  <th className="px-4 py-3">Model</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Latency</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {aiLogs.slice(0, 15).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-xs font-medium text-slate-900">
                      {log.promptType}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {log.modelUsed}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {log.classificationSource}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {log.executionTimeMs} ms
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-medium ${
                          log.httpStatus >= 200 && log.httpStatus < 300
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        HTTP {log.httpStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
