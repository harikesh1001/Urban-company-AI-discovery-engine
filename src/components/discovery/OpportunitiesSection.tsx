"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, X } from "lucide-react";

interface OpportunitiesSectionProps {
  opportunities: any[];
  loading: boolean;
}

export function OpportunitiesSection({
  opportunities,
  loading,
}: OpportunitiesSectionProps) {
  const [selectedOpp, setSelectedOpp] = useState<any | null>(null);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl" />
        <div className="h-44 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  function exportPrdMarkdown(opp: any) {
    const md = [
      `# ${opp.title}`,
      "",
      `- **Epistemic Status**: ${opp.epistemicStatus}`,
      `- **Priority Score**: ${opp.calculatedPriorityScore ?? "N/A"}`,
      `- **Scores**: Severity ${opp.severityScore}/5 | Evidence ${opp.evidenceStrengthScore}/5 | Repeat Signal ${opp.repeatImpactScore}/5 | Addressability ${opp.addressabilityScore}/5 | Feasibility ${opp.feasibilityScore}/5`,
      "",
      "## Problem Statement",
      opp.problemStatement,
      "",
      "## Proposed Solution",
      opp.proposedSolution,
      "",
      "## Linked Evidence",
      ...(opp.opportunityEvidence ?? []).map(
        (ev: any) =>
          `- [${ev.directionOrRole}] "${ev.evidenceSpan?.exactText ?? ""}" — ${ev.note}`
      ),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${opp.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-prd.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Product Opportunities
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Prioritized product opportunities scored on severity, evidence strength, repeat signal, addressability, and feasibility.
        </p>
      </div>

      {opportunities.length === 0 ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            No persisted ProductOpportunity rows in PostgreSQL yet
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            The <code>ProductOpportunity</code> table currently has <strong>0</strong> rows. Valid opportunities require scored dimensions (1–5) and at least one linked <code>EvidenceSpan</code> + <code>SourceOccurrence</code> via <code>POST /api/opportunities</code> (disabled in Read-Only Public Mode). The provisionally selected Phase 8 opportunity (<strong>Home Care &amp; Recovery Companion</strong>) is implemented as an interactive prototype.
          </p>
          <div>
            <Link
              href="/companion"
              className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Open Home Care Companion MVP →
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Opportunity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Evidence</th>
                  <th className="px-4 py-3">Repeat</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {opportunities.map((opp) => (
                  <tr key={opp.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {opp.title}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                        {opp.epistemicStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {opp.calculatedPriorityScore ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {opp.severityScore}/5
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {opp.evidenceStrengthScore}/5
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {opp.repeatImpactScore}/5
                    </td>
                    <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOpp(opp)}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => exportPrdMarkdown(opp)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" /> PRD
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSelectedOpp(null)}
          />
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl overflow-y-auto p-6 z-10 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600">
                  {selectedOpp.epistemicStatus}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  {selectedOpp.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOpp(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
                Problem Statement
              </div>
              <p className="text-sm text-slate-800">
                {selectedOpp.problemStatement}
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
                Proposed Solution
              </div>
              <p className="text-sm text-slate-800">
                {selectedOpp.proposedSolution}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>Severity: {selectedOpp.severityScore}/5</div>
              <div>Evidence: {selectedOpp.evidenceStrengthScore}/5</div>
              <div>Repeat Signal: {selectedOpp.repeatImpactScore}/5</div>
              <div>Addressability: {selectedOpp.addressabilityScore}/5</div>
              <div>Feasibility: {selectedOpp.feasibilityScore}/5</div>
              <div>
                Priority Score:{" "}
                <strong>{selectedOpp.calculatedPriorityScore ?? "—"}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => exportPrdMarkdown(selectedOpp)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Download className="w-3.5 h-3.5" /> Export PRD Markdown
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
