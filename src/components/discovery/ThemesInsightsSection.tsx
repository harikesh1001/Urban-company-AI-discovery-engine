"use client";

import React from "react";

interface ThemesInsightsSectionProps {
  themes: any[];
  questions: any[];
  insights: any[];
  loading: boolean;
}

export function ThemesInsightsSection({
  themes,
  questions,
  insights,
  loading,
}: ThemesInsightsSectionProps) {
  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl" />
        <div className="h-40 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Themes &amp; Insights
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Traceable research themes, supporting vs. contradictory evidence spans, and validation status.
        </p>
      </div>

      {/* Themes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Research Themes ({themes.length})
          </h2>
        </div>

        {themes.length === 0 ? (
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              No persisted ResearchTheme records in PostgreSQL yet
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The database currently holds <strong>5,105</strong> unique <code>SourceRecord</code>s and <strong>383</strong> <code>EvidenceSpan</code>s, while <code>ResearchTheme</code> has <strong>0</strong> rows. Valid themes require at least one linked <code>EvidenceSpan</code> + <code>SourceOccurrence</code> and an explicit epistemic status (<code>EXPLORATORY_DISCOVERY</code> vs <code>VALIDATED_RESEARCH</code>).
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {themes.map((theme) => {
              const latest = theme.versions?.[0];
              const evidence = latest?.themeEvidence ?? [];
              const supporting = evidence.filter(
                (e: any) => e.directionOrRole === "SUPPORTS_THEME"
              ).length;
              const contradicting = evidence.filter(
                (e: any) => e.directionOrRole === "CONTRADICTS_THEME"
              ).length;

              return (
                <div
                  key={theme.id}
                  className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {theme.title}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded text-xs font-semibold ${
                        theme.epistemicStatus === "VALIDATED_RESEARCH"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {theme.epistemicStatus}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{theme.description}</p>
                  <div className="flex gap-4 text-xs text-slate-600">
                    <span className="text-emerald-700 font-medium">
                      Supporting: {supporting}
                    </span>
                    <span className="text-red-700 font-medium">
                      Contradictory: {contradicting}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Questions & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Research Questions ({questions.length})
          </h2>
          {questions.length === 0 ? (
            <p className="text-xs text-slate-500">
              No persisted ResearchQuestion rows yet. Questions link open hypotheses to empirical insights.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {questions.map((q) => (
                <li
                  key={q.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <div className="font-medium text-slate-900">
                    {q.questionText}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{q.status}</div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Research Insights ({insights.length})
          </h2>
          {insights.length === 0 ? (
            <p className="text-xs text-slate-500">
              No persisted ResearchInsight rows yet. Each insight must reference verified EvidenceSpans.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {insights.map((ins) => (
                <li
                  key={ins.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200"
                >
                  <div className="font-medium text-slate-900">{ins.title}</div>
                  <div className="text-xs text-slate-600 mt-1">
                    {ins.observationSummary}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
