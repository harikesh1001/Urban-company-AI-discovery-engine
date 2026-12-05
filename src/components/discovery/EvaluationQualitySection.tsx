"use client";

import React from "react";

interface EvaluationQualitySectionProps {
  qc: any;
  evaluation: any;
  loading: boolean;
}

export function EvaluationQualitySection({
  qc,
  evaluation,
  loading,
}: EvaluationQualitySectionProps) {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Evaluation &amp; Quality
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Deterministic QC checks, Golden Set benchmark status, evaluation runs, and AI audit logs.
        </p>
      </div>

      {/* QC Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Verified Public</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {qc?.verifiedPublicCount ?? 0}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Unverified Candidates</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">
            {qc?.unverifiedCandidateCount ?? 0}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Golden Set Records</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {goldenSetCount}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Evaluation Runs</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {evalRuns.length}
          </div>
        </div>
      </section>

      {/* Unavailable Metric Disclosure */}
      {(goldenSetCount === 0 || evalRuns.length === 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-1">
          <div className="font-semibold">
            Benchmark Precision / Recall / Cohen&apos;s Kappa Currently Unavailable
          </div>
          <p>
            The database currently contains <strong>{goldenSetCount}</strong> human-annotated <code>GoldenSetRecord</code>s and <strong>{evalRuns.length}</strong> <code>EvaluationRun</code>s. Accuracy, Macro-F1, and Cohen&apos;s Kappa cannot be computed until independent human researchers annotate a Golden Set and execute an evaluation run.
          </p>
        </div>
      )}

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
