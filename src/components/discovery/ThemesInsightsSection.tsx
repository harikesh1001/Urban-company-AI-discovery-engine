"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Sparkles, Plus } from "lucide-react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

interface ThemesInsightsSectionProps {
  themes: any[];
  questions: any[];
  insights: any[];
  initialSuggestedPayload?: any;
  loading: boolean;
  progressPct?: number;
  stageMessage?: string;
  error?: string | null;
  onRetry?: () => void;
  readOnlyMode: boolean;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
  onRefreshThemes: () => void;
}

let cachedThemesPayload: any = null;

export function ThemesInsightsSection({
  themes,
  questions,
  insights,
  initialSuggestedPayload,
  loading,
  progressPct,
  stageMessage,
  error,
  onRetry,
  readOnlyMode,
  onAction,
  onRefreshThemes,
}: ThemesInsightsSectionProps) {
  if (initialSuggestedPayload && !cachedThemesPayload) {
    cachedThemesPayload = initialSuggestedPayload;
  }
  const [candidates, setCandidates] = useState<any[] | null>(
    initialSuggestedPayload?.candidates ?? cachedThemesPayload?.candidates ?? null
  );
  const [denominatorUsed, setDenominatorUsed] = useState<number>(
    initialSuggestedPayload?.denominatorUsed ??
      cachedThemesPayload?.denominatorUsed ??
      0
  );
  const [opportunityEvals, setOpportunityEvals] = useState<any[]>(
    initialSuggestedPayload?.opportunityEvaluations ??
      cachedThemesPayload?.opportunityEvaluations ??
      []
  );
  const [syntheticScenarios, setSyntheticScenarios] = useState<any[]>(
    initialSuggestedPayload?.syntheticScenarios ??
      cachedThemesPayload?.syntheticScenarios ??
      []
  );
  const [syntheticDisclaimer, setSyntheticDisclaimer] = useState<string>(
    initialSuggestedPayload?.syntheticDisclaimer ??
      cachedThemesPayload?.syntheticDisclaimer ??
      ""
  );
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  const applyPayload = useCallback((data: any) => {
    cachedThemesPayload = data;
    setCandidates(data.candidates ?? []);
    setDenominatorUsed(data.denominatorUsed ?? 0);
    setOpportunityEvals(data.opportunityEvaluations ?? []);
    setSyntheticScenarios(data.syntheticScenarios ?? []);
    setSyntheticDisclaimer(data.syntheticDisclaimer ?? "");
  }, []);

  useEffect(() => {
    if (initialSuggestedPayload) {
      applyPayload(initialSuggestedPayload);
    }
  }, [initialSuggestedPayload, applyPayload]);

  const loadCandidateThemes = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh && (initialSuggestedPayload || cachedThemesPayload)) {
        applyPayload(initialSuggestedPayload ?? cachedThemesPayload);
        return;
      }
      setSuggestLoading(true);
      setSuggestError(null);
      try {
        const res = await fetch("/api/themes/suggest");
        if (!res.ok) throw new Error("Failed to synthesize evidence clusters.");
        const data = await res.json();
        applyPayload(data);
      } catch (err) {
        setSuggestError(
          err instanceof Error
            ? err.message
            : "Failed to synthesize evidence clusters."
        );
      } finally {
        setSuggestLoading(false);
      }
    },
    [initialSuggestedPayload, applyPayload]
  );

  useEffect(() => {
    if (!initialSuggestedPayload) {
      void loadCandidateThemes(false);
    }
  }, [initialSuggestedPayload, loadCandidateThemes]);

  async function saveCandidateAsExploratory(cand: any) {
    if (!cand.sampleEvidenceLinks?.length) return;
    const ok = await onAction(
      () =>
        fetch("/api/themes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cand.suggestedTitle,
            description: `Exploratory theme clustered from ${cand.uniqueRecordCount} empirical records (${cand.negativeCount} negative, ${cand.positiveCount} positive).`,
            epistemicStatus: "EXPLORATORY_DISCOVERY",
            evidenceLinks: cand.sampleEvidenceLinks.map((l: any) => ({
              evidenceSpanId: l.evidenceSpanId,
              sourceOccurrenceId: l.sourceOccurrenceId,
              directionOrRole: "SUPPORTS_THEME",
              note: `Linked from ${cand.frictionCategory} cluster.`,
            })),
          }),
        }),
      `Saved "${cand.suggestedTitle}" as EXPLORATORY_DISCOVERY theme.`
    );
    if (ok) onRefreshThemes();
  }

  if (error && candidates === null) {
    return (
      <div className="space-y-4">
        <ModuleErrorBanner
          title="Unable to load Themes & Insights"
          message={error}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (loading || (suggestLoading && candidates === null)) {
    return (
      <div className="space-y-4">
        <ModuleProgressBanner
          title="Loading Themes & Insights"
          stageMessage={stageMessage ?? "Generating themes and insights"}
          progressPct={typeof progressPct === "number" ? progressPct : null}
          detailText="Synthesizing candidate friction clusters, opportunity evaluations, and evidence links across the corpus."
        />
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-slate-200 rounded-xl" />
          <div className="h-40 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {suggestError && (
        <ModuleErrorBanner
          title="Unable to refresh evidence clusters"
          message={suggestError}
          onRetry={() => void loadCandidateThemes(true)}
        />
      )}
      {suggestLoading && candidates !== null && (
        <ModuleProgressBanner
          title="Refreshing Evidence Clusters"
          stageMessage="Analyzing customer feedback and updating cluster counts"
        />
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Themes &amp; Insights Studio
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Discover candidate friction patterns from real classified evidence, link supporting and contradictory EvidenceSpans, and separate exploratory AI clusters from researcher-validated themes.
          </p>
        </div>
        <button
          type="button"
          disabled={suggestLoading}
          onClick={() => void loadCandidateThemes(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 self-start"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {suggestLoading
            ? "Refreshing Evidence Clusters..."
            : "Refresh Evidence Clusters"}
        </button>
      </div>

      {/* AI-Assisted Candidate Themes (Never auto-validated) */}
      {candidates !== null && (
        <section className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                AI/Data-Assisted Candidate Clusters (Not Validated)
              </span>
              <h2 className="text-sm font-bold text-slate-900 mt-0.5">
                {candidates.length} Candidate Friction Patterns Found in {denominatorUsed} Empirical Records
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {candidates.map((c) => (
              <div
                key={c.frictionCategory}
                className="bg-white p-4 rounded-xl border border-indigo-100 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-sm text-slate-900">
                    {c.suggestedTitle}
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    EXPLORATORY CANDIDATE
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  <strong>{c.uniqueRecordCount}</strong> / {c.denominatorUsed ?? denominatorUsed} eligible records (
                  {(((c.uniqueRecordCount ?? 0) / Math.max(1, c.denominatorUsed ?? denominatorUsed)) * 100).toFixed(1)}%) •{" "}
                  <span className="text-red-700">{c.negativeCount} negative/mixed</span>{" "}
                  •{" "}
                  <span className="text-emerald-700">
                    {c.positiveCount} positive/counterevidence
                  </span>
                </div>
                {c.observationStatement && (
                  <p className="text-[11px] text-slate-600">{c.observationStatement}</p>
                )}
                {c.hypothesisStatement && (
                  <p className="text-[11px] text-indigo-800 bg-indigo-50/60 p-2 rounded">
                    {c.hypothesisStatement}
                  </p>
                )}
                {c.sampleEvidenceLinks?.[0] && (
                  <p className="text-xs text-slate-600 italic bg-slate-50 p-2 rounded">
                    &ldquo;{c.sampleEvidenceLinks[0].exactText}&rdquo;
                  </p>
                )}
                {c.contradictoryOrPositiveQuotes?.[0] && (
                  <p className="text-[11px] text-emerald-800 italic bg-emerald-50/70 p-2 rounded">
                    Counterevidence / Praise: &ldquo;{c.contradictoryOrPositiveQuotes[0].exactText}&rdquo;
                  </p>
                )}
                {!readOnlyMode && c.sampleEvidenceLinks?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void saveCandidateAsExploratory(c)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save as Exploratory Theme
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {opportunityEvals.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Evidence-Led Opportunity Candidate Evaluation (Empirical Only)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {opportunityEvals.map((opp) => (
              <div key={opp.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="font-semibold text-slate-900">{opp.title}</div>
                <div className="text-[11px] font-medium text-indigo-700">
                  {opp.assessmentStatus.replace(/_/g, " ")}
                </div>
                <p className="text-slate-700">{opp.observation}</p>
                <p className="text-amber-800 bg-amber-50 p-2 rounded text-[11px]">
                  <strong>Challenge:</strong> {opp.challengeOrCounterevidence}
                </p>
                <div className="text-[10px] text-slate-500">
                  {opp.syntheticScenariosLinked} linked synthetic scenario(s) — {opp.validationDisclaimer}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {syntheticScenarios.length > 0 && (
        <section className="bg-purple-50/50 border border-purple-200 rounded-xl p-5 space-y-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-purple-800">
              Separate Synthetic Scenario Library ({syntheticScenarios.length} Non-Empirical Probes)
            </span>
            <p className="text-xs text-purple-900 mt-0.5">{syntheticDisclaimer}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {syntheticScenarios.map((s) => (
              <div key={s.id} className="bg-white p-3 rounded-lg border border-purple-100 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{s.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 font-semibold shrink-0">
                    SYNTHETIC
                  </span>
                </div>
                <div className="text-[10px] text-slate-500">
                  {s.domain.replace(/_/g, " ")} · {s.intendedUse.replace(/_/g, " ")}
                </div>
                <p className="text-slate-600 text-[11px]">{s.scenarioText}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Persisted Themes */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Persisted Research Themes ({themes.length})
        </h2>

        {themes.length === 0 ? (
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              No persisted ResearchTheme records in PostgreSQL yet
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Click <strong>&ldquo;Discover Candidate Themes from Evidence&rdquo;</strong> above to inspect empirical clusters across the 153 classified records and 383 EvidenceSpans. In Local Researcher Admin mode, you can promote any candidate cluster into a persisted <code>EXPLORATORY_DISCOVERY</code> theme.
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
              No persisted ResearchQuestion rows yet.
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
              No persisted ResearchInsight rows yet.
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
