"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
import type { WorkspaceSection } from "./WorkspaceShell";

interface OverviewSectionProps {
  qc: any;
  analytics: any;
  themesCount: number;
  opportunitiesCount: number;
  loading: boolean;
  onNavigate: (section: WorkspaceSection) => void;
}

export function OverviewSection({
  qc,
  analytics,
  themesCount,
  opportunitiesCount,
  loading,
  onNavigate,
}: OverviewSectionProps) {
  if (loading && !analytics) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="h-48 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  const funnel = analytics?.funnel;
  const recentRuns: any[] = analytics?.recentRuns ?? [];
  const reviewCounts = analytics?.distributions?.reviewStatus ?? {};
  const unreviewedCount = reviewCounts["UNREVIEWED"] ?? 0;

  const recommendedAction =
    unreviewedCount > 0
      ? {
          title: `Review ${unreviewedCount} pending AI classifications`,
          description:
            "AI classifications remain unverified candidates until a human researcher approves, rejects, or corrects them.",
          cta: "Open Classification & Review",
          target: "review" as WorkspaceSection,
        }
      : themesCount === 0
        ? {
            title: "Synthesize validated themes & opportunities",
            description:
              "Empirical evidence and AI spans are persisted; no themes or opportunities have been persisted to PostgreSQL yet.",
            cta: "Open Themes & Insights",
            target: "themes" as WorkspaceSection,
          }
        : {
            title: "Query grounded evidence with Research Copilot",
            description:
              "Ask questions across verified public records and exact EvidenceSpans.",
            cta: "Open Research Copilot",
            target: "copilot" as WorkspaceSection,
          };

  const journeySteps = [
    {
      step: "1",
      title: "Collect & Screen",
      desc: "Inspect source runs and ingest public customer feedback.",
      done: (funnel?.uniqueSourceRecords ?? 0) > 0,
      target: "collection" as WorkspaceSection,
    },
    {
      step: "2",
      title: "Browse Provenance",
      desc: "Filter records, inspect exact EvidenceSpans, and verify URLs.",
      done: (qc?.verifiedPublicCount ?? 0) > 0,
      target: "library" as WorkspaceSection,
    },
    {
      step: "3",
      title: "Human Review",
      desc: "Approve, reject, or correct AI classifications before synthesis.",
      done: (funnel?.humanReviewedCount ?? 0) > 0,
      target: "review" as WorkspaceSection,
    },
    {
      step: "4",
      title: "Themes & MVP",
      desc: "Link evidence into opportunities and test the Home Care Companion.",
      done: opportunitiesCount > 0,
      target: "opportunities" as WorkspaceSection,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Workspace Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Diagnose post-first-service customer friction for Urban Company using provenance-preserved public evidence, human-reviewed classifications, and the Home Care Companion MVP.
          </p>
        </div>
        <Link
          href="/companion"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors self-start"
        >
          Open Home Care Companion MVP <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Recommended Next Action */}
      <div className="bg-white border border-indigo-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Recommended Next Action
            </div>
            <div className="text-base font-semibold text-slate-900 mt-0.5">
              {recommendedAction.title}
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              {recommendedAction.description}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(recommendedAction.target)}
          className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shrink-0 self-start sm:self-center"
        >
          {recommendedAction.cta}
        </button>
      </div>

      {/* First-Time User Journey */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Research Workflow Guide
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {journeySteps.map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => onNavigate(s.target)}
              className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-indigo-600">
                  Step {s.step}
                </span>
                {s.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    Pending
                  </span>
                )}
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {s.title}
              </div>
              <p className="text-xs text-slate-600 mt-1">{s.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Core Empirical Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-medium text-slate-500">
            Unique Empirical Records
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {funnel?.uniqueSourceRecords ?? qc?.totalRecords ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {funnel?.totalOccurrences ?? qc?.totalOccurrences ?? 0} total occurrences
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-medium text-slate-500">
            AI Classifications
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {funnel?.classifiedCount ?? qc?.totalClassifications ?? 0}
          </div>
          <div className="text-xs text-amber-700 mt-1">
            {unreviewedCount} unreviewed • {funnel?.humanReviewedCount ?? 0} human reviewed
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-medium text-slate-500">
            Persisted Themes
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {themesCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Requires evidence-linked synthesis
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs font-medium text-slate-500">
            Product Opportunities
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {opportunitiesCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {funnel?.goldenSetCount ?? 0} Golden Set records
          </div>
        </div>
      </section>

      {/* Pipeline Funnel + Recent Collection Runs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Evidence Pipeline Funnel
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("library")}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Browse Library →
            </button>
          </div>
          <dl className="space-y-2.5 text-sm">
            {[
              ["Total Occurrences Collected", funnel?.totalOccurrences ?? 0],
              ["Duplicates Linked", funnel?.duplicatesRemoved ?? 0],
              ["Unique SourceRecords", funnel?.uniqueSourceRecords ?? 0],
              ["Excluded (InstaHelp / Short)", funnel?.shortOrExcludedTotal ?? 0],
              ["Eligible Active Records", funnel?.eligibleActiveRecords ?? 0],
              ["Deep AI Classifications", funnel?.classifiedCount ?? 0],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0"
              >
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-semibold text-slate-900">{val}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Collection Runs
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("collection")}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              View All Runs →
            </button>
          </div>
          {recentRuns.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No collection runs recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentRuns.slice(0, 6).map((run) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between text-xs py-2 border-b border-slate-100 last:border-0"
                >
                  <div>
                    <span className="font-semibold text-slate-900">
                      {run.sourceKey}
                    </span>
                    <span className="text-slate-500 ml-2">
                      {new Date(run.startedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600">
                      +{run.recordsAccepted} / {run.recordsAttempted}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-medium ${
                        run.runStatus === "SUCCEEDED"
                          ? "bg-emerald-50 text-emerald-700"
                          : run.runStatus.startsWith("PARTIAL")
                            ? "bg-amber-50 text-amber-700"
                            : "bg-red-50 text-red-700"
                      }`}
                    >
                      {run.runStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
