"use client";

import React from "react";

interface CustomerJourneySectionProps {
  journey: any;
  loading: boolean;
}

export function CustomerJourneySection({
  journey,
  loading,
}: CustomerJourneySectionProps) {
  if (loading && !journey) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl" />
        <div className="h-48 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  const stages: any[] = journey?.stages ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Customer Journey Intelligence
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Reconstructed from{" "}
          <strong>{journey?.totalClassifiedUniqueRecords ?? 0}</strong>{" "}
          unique classified <code>SourceRecord</code>s. Multiple occurrences of the same customer record are never double-counted.
        </p>
      </div>

      {stages.length === 0 ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-600">
          No classified journey stage signals found yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {stages.map((s) => (
            <div
              key={s.stage}
              className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  {s.stage.replace(/_/g, " ")}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                  {s.uniqueRecordCount} unique records
                </span>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                <span className="text-red-700 font-medium">
                  Negative: {s.negativeCount}
                </span>
                <span className="text-emerald-700 font-medium">
                  Positive: {s.positiveCount}
                </span>
                <span className="text-slate-600">
                  Mixed/Neutral: {s.mixedOrNeutralCount}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg">
                <div>
                  <div className="font-semibold text-slate-700 mb-1">
                    Top Frictions
                  </div>
                  {(s.topFrictions ?? []).map((f: any) => (
                    <div key={f.friction} className="flex justify-between text-slate-600">
                      <span className="truncate">{f.friction.replace(/_/g, " ")}</span>
                      <span className="font-semibold ml-1">{f.count}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="font-semibold text-slate-700 mb-1">
                    Repeat Signals
                  </div>
                  <div className="text-slate-600">
                    Repeat: <strong>{s.repeatSignals?.repeatReported ?? 0}</strong>
                  </div>
                  <div className="text-red-700">
                    Non-return: <strong>{s.repeatSignals?.nonReturnReported ?? 0}</strong>
                  </div>
                  <div className="text-amber-700">
                    Switched: <strong>{s.repeatSignals?.alternativeProviderReported ?? 0}</strong>
                  </div>
                </div>
              </div>

              {s.sampleSpans?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase text-slate-400">
                    Verbatim EvidenceSpans
                  </div>
                  {s.sampleSpans.map((sp: any, idx: number) => (
                    <div
                      key={`${sp.recordId}-${idx}`}
                      className="text-xs text-slate-700 italic bg-indigo-50/50 border border-indigo-100 p-2 rounded"
                    >
                      &ldquo;{sp.exactText}&rdquo;
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
