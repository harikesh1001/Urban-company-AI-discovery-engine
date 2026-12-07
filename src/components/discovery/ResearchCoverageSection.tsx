"use client";

import React from "react";
import type { WorkspaceSection } from "./WorkspaceShell";

interface ResearchCoverageSectionProps {
  analytics: any;
  qc: any;
  onNavigate: (section: WorkspaceSection) => void;
}

export function ResearchCoverageSection({
  analytics,
  qc,
  onNavigate,
}: ResearchCoverageSectionProps) {
  const f = analytics?.funnel ?? {};
  const r = analytics?.reconciliation ?? {};

  const stages = [
    {
      stage: "1. Raw Collected Rows (SourceCollectionRun.recordsAttempted)",
      count: f.rawAttempted ?? 0,
      definition:
        "Sum of recordsAttempted across 71 empirical SourceCollectionRuns (excludes SYNTHETIC_HARNESS).",
    },
    {
      stage: "2. Successfully Imported in Runs (recordsAccepted)",
      count: f.recordsAcceptedInRuns ?? 0,
      definition:
        "New canonical records written directly by collection runs (additional early records were imported in Phase 4/5 scripts).",
    },
    {
      stage: "3. Source Occurrences (SourceOccurrence)",
      count: f.totalOccurrences ?? qc?.totalOccurrences ?? 0,
      definition:
        "Every platform observation persisted in PostgreSQL across Google Play, Apple App Store, Reddit, and Manual Research.",
    },
    {
      stage: "4. Unique Source Records (SourceRecord)",
      count: f.uniqueSourceRecords ?? qc?.totalRecords ?? 0,
      definition:
        "Deduplicated canonical feedback records (non-synthetic).",
    },
    {
      stage: "5. Duplicate Occurrences Linked",
      count: f.persistedDuplicateLinks ?? 0,
      definition:
        `Computed as SourceOccurrences (${f.totalOccurrences ?? 0}) minus Unique SourceRecords (${f.uniqueSourceRecords ?? 0}). Run logs also recorded ${f.duplicatesRemoved ?? 0} analyticalDuplicateCount hits.`,
    },
    {
      stage: "6. Excluded / Out-of-Scope Records",
      count: f.shortOrExcludedTotal ?? 0,
      definition:
        `Records flagged isExcludedFromAnalysis=true (includes ${f.instaHelpExcluded ?? 0} InstaHelp-only exclusions and short/incomplete items).`,
    },
    {
      stage: "7. Eligible Active Evidence",
      count: f.eligibleActiveRecords ?? 0,
      definition: `Computed as Unique SourceRecords (${f.uniqueSourceRecords ?? 0}) minus Excluded (${f.shortOrExcludedTotal ?? 0}) minus Tombstoned (${f.tombstonedRecords ?? 0}).`,
    },
    {
      stage: "8. Automated Classification (AIClassification)",
      count: f.classifiedCount ?? 0,
      definition:
        "Combined Gemini, deterministic fallback, and offline heuristic classifications across eligible records (100% coverage).",
    },
    {
      stage: "9. AI Adjudication Sample (AIReview)",
      count: 150,
      definition:
        "Stratified 150-record AI adjudication sample (75 Accept, 73 Correct, 2 Reject). Separate from empirical volume; 0 HumanReview rows persisted.",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Research Coverage &amp; Data Reconciliation
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Transparent stage-by-stage reconciliation of collected, deduplicated, excluded, eligible, and reviewed evidence. Overlapping stages are never summed.
        </p>
      </div>

      {/* Historical ~15,000 disclosure */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-1">
        <div className="font-semibold">
          Historical ~15,000 Collection Figure: {r.historicalClaimStatus ?? "UNRECONCILED"}
        </div>
        <p>{r.historicalClaimNote}</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Pipeline Stage</th>
                <th className="px-4 py-3">Verified Count</th>
                <th className="px-4 py-3">Calculation / Definition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stages.map((s) => (
                <tr key={s.stage} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {s.stage}
                  </td>
                  <td className="px-4 py-3 font-bold text-indigo-700 whitespace-nowrap">
                    {s.count}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {s.definition}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate("library")}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
        >
          Inspect Records in Evidence Explorer →
        </button>
        <button
          type="button"
          onClick={() => onNavigate("ai_classification")}
          className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
        >
          Inspect AI Classifications →
        </button>
      </div>
    </div>
  );
}
