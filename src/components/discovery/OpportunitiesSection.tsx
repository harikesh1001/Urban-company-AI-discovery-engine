"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, X } from "lucide-react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

interface OpportunitiesSectionProps {
  opportunities: any[];
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function OpportunitiesSection({
  opportunities,
  loading,
  error,
  onRetry,
}: OpportunitiesSectionProps) {
  const [selectedOpp, setSelectedOpp] = useState<any | null>(null);

  if (error && opportunities.length === 0) {
    return (
      <div className="space-y-4">
        <ModuleErrorBanner
          title="Unable to load Product Strategy & Opportunities"
          message={error}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <ModuleProgressBanner
          title="Loading Product Strategy & Solution"
          stageMessage="Evaluating product opportunities and sensitivity scores"
          detailText="Retrieving persisted opportunities, evidence links, and decision rationale."
        />
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-slate-200 rounded-xl" />
          <div className="h-44 bg-slate-200 rounded-xl" />
        </div>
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
          Product Strategy &amp; Solution
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Research evidence → Customer problem → Opportunity prioritization → Product decision → Home Care Companion → Proposed success metrics.
        </p>
      </div>

      {opportunities.length === 0 ? (
        <div className="space-y-6">
          {/* 8.1 Research-Backed Opportunity Prioritization */}
          <section className="bg-white p-6 rounded-xl border border-indigo-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Selected Opportunity • Score 52 / 55 (AI-Assisted Decision Aid)
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  Home Care &amp; Recovery Companion
                </h2>
              </div>
              <Link
                href="/companion"
                className="inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shrink-0 self-start"
              >
                Open Home Care Companion →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-semibold text-slate-900">8.2 Target Customer Segment</div>
                <p className="text-slate-600 leading-relaxed">
                  <strong>Target segment hypothesis:</strong> Repeat home-service users and households managing multiple appliances or recurring home-maintenance needs (observed categories: 324 AC/appliance, 771 home cleaning, 247 repair, 180 multi-category records; no demographic or age/income claims inferred).
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-semibold text-slate-900">8.3 Synthesized Problem Statement</div>
                <p className="text-slate-600 leading-relaxed">
                  Customers who use multiple home services need a reliable way to retain service information, understand ongoing maintenance requirements, and manage service-related issues after a visit. Without a consolidated service memory and clear follow-up experience, customers may struggle to find previous service details or understand what to do next.
                </p>
              </div>
            </div>
          </section>

          {/* Prioritization & Four-View Sensitivity Table */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Opportunity Prioritization &amp; Four-View Sensitivity Analysis
              </h3>
              <span className="text-[11px] text-slate-500">
                AI-assisted scoring, not independently validated customer demand
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Opportunity</th>
                    <th className="px-4 py-3">Decision</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Full Corpus (4,572)</th>
                    <th className="px-4 py-3">Non-Offline (729)</th>
                    <th className="px-4 py-3">AI-Adjudicated (150)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-indigo-50/40">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      1. Home Care &amp; Recovery Companion
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                        Selected (#1)
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">52 / 55</td>
                    <td className="px-4 py-3">1,780</td>
                    <td className="px-4 py-3">271</td>
                    <td className="px-4 py-3">41</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      2. Direct Warranty &amp; Damage Resolution Fast-Track
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-semibold">
                        Secondary capability (integrated)
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">39 / 55</td>
                    <td className="px-4 py-3">1,041</td>
                    <td className="px-4 py-3">233</td>
                    <td className="px-4 py-3">25</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      3. Pre-Visit Pricing &amp; Rate-Card Transparency
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                        Deferred
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">35 / 55</td>
                    <td className="px-4 py-3">352</td>
                    <td className="px-4 py-3">117</td>
                    <td className="px-4 py-3">19</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
              <strong>Rationale:</strong> Home Care &amp; Recovery Companion ranked #1 across all four sensitivity views. Direct Warranty Fast-Track is integrated as the Issue Resolution tracker inside the Companion, while Pre-Visit Pricing Transparency is deferred because repair quote variance frequently reflects hardware diagnostics.
            </div>
          </section>

          {/* 8.4 Proposed Solution: Research -> Companion Mapping */}
          <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                8.4 Proposed Solution — Home Care Companion
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Current implementation does not connect to live Urban Company booking, payment, professional dispatch, CRM, or support-ticket systems.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ["Access previous service information", "My Services & Service Memory (notes, dates, warranties)"],
                ["Understand ongoing maintenance", "Care & Maintenance (checklists & user reminders)"],
                ["Follow up on service problems", "Issue Resolution (5-stage post-service tracker)"],
                ["Retrieve answers from household service history", "AI Companion (grounded Q&A with citations & abstention)"],
              ].map(([need, resp]) => (
                <div key={need} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-600">{need}</div>
                  <div className="font-semibold text-slate-900 mt-0.5">→ {resp}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 8.5 Proposed Success Metrics */}
          <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                8.5 Proposed Success Metrics (Targets — Not Achieved Outcomes)
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">
                Primary Outcome: 90-day repeat-booking rate
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs text-slate-700">
              {[
                "Service memory creation & retrieval rate",
                "Maintenance reminder engagement",
                "Issue-resolution completion rate",
                "Time to issue resolution (once live ops data available)",
                "Successful AI retrieval rate vs. unsupported answer rate",
                "Customer satisfaction after issue resolution",
              ].map((m) => (
                <div key={m} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  {m}
                </div>
              ))}
            </div>
          </section>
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
