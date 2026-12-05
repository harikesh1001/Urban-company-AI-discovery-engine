"use client";

import React, { useState } from "react";

interface EvaluationQualitySectionProps {
  qc: any;
  analytics?: any;
  evaluation: any;
  loading: boolean;
  readOnlyMode?: boolean;
  onAction?: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
  onRefresh?: () => void;
}

export function EvaluationQualitySection({
  qc,
  analytics,
  evaluation,
  loading,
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

  if (loading && !evaluation) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl" />
        <div className="h-44 bg-slate-200 rounded-xl" />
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
          Data Quality, Golden Set &amp; Evaluation
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Human Golden Set annotation, precision/recall/F1 evaluation against ground truth, fallback rate, and AI interaction audit logs.
        </p>
      </div>

      {/* QC & Coverage Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Classification Coverage</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {funnel.classificationCoveragePct ?? 0}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {totalClassifications} / {funnel.eligibleActiveRecords ?? 0} eligible
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Human Reviewed</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {funnel.humanReviewedCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {funnel.humanReviewCoveragePct ?? 0}% of classified
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Golden Set Size</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {goldenSetCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Target: 200–300 human-annotated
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
          <div className="text-xs text-slate-500">Evaluation Runs</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {evalRuns.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {funnel.unclassifiedEligibleRecords ?? 0} unclassified remaining
          </div>
        </div>
      </section>

      {/* Unavailable Metric Disclosure */}
      {(goldenSetCount === 0 || evalRuns.length === 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-1">
          <div className="font-semibold">
            Benchmark Precision / Recall / Macro-F1 Currently Unavailable
          </div>
          <p>
            The database currently contains <strong>{goldenSetCount}</strong> human-annotated <code>GoldenSetRecord</code>s and <strong>{evalRuns.length}</strong> <code>EvaluationRun</code>s. Precision, Recall, Macro-F1, and Confusion Matrix metrics cannot be reported until authorized human researchers annotate a Golden Set and run evaluation.
          </p>
        </div>
      )}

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
