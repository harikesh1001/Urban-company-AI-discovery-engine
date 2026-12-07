"use client";

import React from "react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

interface CustomerJourneySectionProps {
  journey: any;
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function CustomerJourneySection({
  journey,
  loading,
  error,
  onRetry,
}: CustomerJourneySectionProps) {
  if (error && !journey) {
    return (
      <div className="space-y-4">
        <ModuleErrorBanner
          title="Unable to load Customer Journey Intelligence"
          message={error}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (loading && !journey) {
    return (
      <div className="space-y-4">
        <ModuleProgressBanner
          title="Loading Customer Journey Intelligence"
          stageMessage="Analyzing customer feedback across service journey stages"
          detailText="Mapping unique classified records and evidence spans without double-counting."
        />
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-slate-200 rounded-xl" />
          <div className="h-48 bg-slate-200 rounded-xl" />
        </div>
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

      {/* End-to-End Problem & Companion Solution Journey */}
      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            End-to-End Product Journey
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-0.5">
            From completed service to ongoing care &amp; grounded AI assistance
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Connects observed empirical journey friction to Companion capabilities (note: live Urban Company booking and support operations are not connected).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            {
              step: "1. Service Delivery",
              need: "Reliable home visit",
              pain: "Rushed or incomplete work (1,371 quality records)",
              response: "Post-service verification checklists in Care",
            },
            {
              step: "2. Service History",
              need: "Retain visit details",
              pain: "Technician notes & dates lost in scattered chats",
              response: "Structured Service Memory in My Services",
            },
            {
              step: "3. Ongoing Care",
              need: "Know when to service next",
              pain: "No clear seasonal maintenance guidance",
              response: "Care checklists & user-controlled reminders",
            },
            {
              step: "4. Issue & AI Follow-Up",
              need: "Clear next steps & answers",
              pain: "Support loops & ungrounded answers (935 records)",
              response: "5-stage Issue Resolution & grounded AI Companion",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5"
            >
              <div className="font-bold text-indigo-700">{item.step}</div>
              <div><strong>Need:</strong> {item.need}</div>
              <div className="text-slate-600"><strong>Pain:</strong> {item.pain}</div>
              <div className="text-slate-900"><strong>Response:</strong> {item.response}</div>
            </div>
          ))}
        </div>
      </section>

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
                  {(s.repeatSignals?.repeatReported ?? 0) === 0 &&
                  (s.repeatSignals?.nonReturnReported ?? 0) === 0 &&
                  (s.repeatSignals?.alternativeProviderReported ?? 0) === 0 ? (
                    <div className="text-slate-500">
                      No explicit repeat/non-return signals in this stage
                    </div>
                  ) : (
                    <>
                      {(s.repeatSignals?.repeatReported ?? 0) > 0 && (
                        <div className="text-slate-600">
                          Repeat: <strong>{s.repeatSignals.repeatReported}</strong>
                        </div>
                      )}
                      {(s.repeatSignals?.nonReturnReported ?? 0) > 0 && (
                        <div className="text-red-700">
                          Non-return: <strong>{s.repeatSignals.nonReturnReported}</strong>
                        </div>
                      )}
                      {(s.repeatSignals?.alternativeProviderReported ?? 0) > 0 && (
                        <div className="text-amber-700">
                          Switched: <strong>{s.repeatSignals.alternativeProviderReported}</strong>
                        </div>
                      )}
                    </>
                  )}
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
