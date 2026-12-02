"use client";

import React, { useEffect, useState } from "react";

type TabKey =
  | "evidence"
  | "review"
  | "themes"
  | "questions"
  | "opportunities"
  | "evaluation";

interface QCSummary {
  totalRecords: number;
  verifiedPublicCount: number;
  unverifiedCandidateCount: number;
  syntheticFixtureCount: number;
  flaggedIncompleteCount: number;
  totalOccurrences: number;
  totalClassifications: number;
  fallbackCount: number;
}

export default function UrbanCompanyDiscoveryPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("evidence");
  const [readOnlyMode, setReadOnlyMode] = useState<boolean>(true);
  const [qc, setQc] = useState<QCSummary | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [themes, setThemes] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadInitial() {
      setLoading(true);
      try {
        const [healthRes, qcRes, recRes, themeRes, qRes, iRes, oppRes, evalRes] =
          await Promise.all([
            fetch("/api/health").then((r) => r.json()),
            fetch("/api/audit/qc").then((r) => r.json()),
            fetch("/api/records?limit=50").then((r) => r.json()),
            fetch("/api/themes").then((r) => r.json()),
            fetch("/api/questions").then((r) => r.json()),
            fetch("/api/insights").then((r) => r.json()),
            fetch("/api/opportunities").then((r) => r.json()),
            fetch("/api/evaluation").then((r) => r.json()),
          ]);

        setReadOnlyMode(Boolean(healthRes.readOnlyPublicMode));
        setQc(qcRes.summary ?? null);
        setRecords(recRes.records ?? []);
        setThemes(themeRes.themes ?? []);
        setQuestions(qRes.questions ?? []);
        setInsights(iRes.insights ?? []);
        setOpportunities(oppRes.opportunities ?? []);
        setEvaluation(evalRes ?? null);
      } catch {
        // Handled gracefully in UI
      } finally {
        setLoading(false);
      }
    }
    loadInitial();
  }, []);

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "evidence", label: "Evidence Browser & Provenance" },
    { key: "review", label: "Classification Review" },
    { key: "themes", label: "Themes & Versions" },
    { key: "questions", label: "Questions & Insights" },
    { key: "opportunities", label: "Opportunities" },
    { key: "evaluation", label: "Evaluation & AI Log" },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 max-w-7xl mx-auto">
      <header className="mb-6 border-b border-slate-200 pb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Urban Company Discovery Engine
          </h1>
          <p className="text-sm text-slate-600">
            Provenance-preserving customer friction discovery, hybrid classification, and opportunity prioritization
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              readOnlyMode
                ? "bg-amber-100 text-amber-900 border border-amber-300"
                : "bg-emerald-100 text-emerald-900 border border-emerald-300"
            }`}
          >
            {readOnlyMode ? "READ_ONLY_PUBLIC_MODE" : "LOCAL RESEARCHER ADMIN"}
          </span>
        </div>
      </header>

      {qc && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <div className="text-xs text-slate-500">Total Source Records</div>
            <div className="text-xl font-bold">{qc.totalRecords}</div>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <div className="text-xs text-slate-500">Verified Public</div>
            <div className="text-xl font-bold text-emerald-700">{qc.verifiedPublicCount}</div>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <div className="text-xs text-slate-500">Unverified Candidates</div>
            <div className="text-xl font-bold text-amber-700">{qc.unverifiedCandidateCount}</div>
          </div>
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <div className="text-xs text-slate-500">Synthetic Test Fixtures</div>
            <div className="text-xl font-bold text-purple-700">{qc.syntheticFixtureCount}</div>
          </div>
        </section>
      )}

      <nav className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="text-sm text-slate-500 py-8">Loading discovery workspace...</div>
      ) : (
        <section className="space-y-4">
          {activeTab === "evidence" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Evidence Browser ({records.length})</h2>
              {records.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No source records ingested yet.
                </p>
              ) : (
                records.map((rec) => (
                  <div key={rec.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-2">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono">
                        {rec.provenanceTier}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                        {rec.domainScope}
                      </span>
                      {rec.isSyntheticFixture && (
                        <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-semibold">
                          SYNTHETIC_TEST_FIXTURE
                        </span>
                      )}
                      <span className="text-slate-500">
                        Occurrences: {rec.occurrences?.length ?? 0}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800">{rec.sanitizedText}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "review" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Classification Review Queue</h2>
              {records.filter((r) => r.classifications?.length > 0).length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No classifications queued for review.
                </p>
              ) : (
                records
                  .filter((r) => r.classifications?.length > 0)
                  .map((rec) => {
                    const cls = rec.classifications[0];
                    return (
                      <div key={rec.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-2">
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 font-semibold">
                            {cls.classificationSource}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                            {cls.reviewStatus}
                          </span>
                          <span className="text-slate-500">
                            Confidence: {cls.confidenceScore ?? "null (fallback)"}
                          </span>
                        </div>
                        <p className="text-sm text-slate-800">{rec.sanitizedText}</p>
                        <p className="text-xs text-slate-600">{cls.explanation}</p>
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {activeTab === "themes" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Themes & Version History ({themes.length})</h2>
              {themes.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No themes synthesized yet.
                </p>
              ) : (
                themes.map((t) => (
                  <div key={t.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{t.title}</h3>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100">
                        {t.epistemicStatus}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{t.description}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "questions" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">
                Research Questions ({questions.length}) & Insights ({insights.length})
              </h2>
              {questions.length === 0 && insights.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No research questions or insights recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {questions.map((q) => (
                    <div key={q.id} className="bg-white p-4 rounded-lg border border-slate-200">
                      <div className="text-xs text-slate-500">{q.status}</div>
                      <div className="font-medium text-sm">{q.questionText}</div>
                    </div>
                  ))}
                  {insights.map((ins) => (
                    <div key={ins.id} className="bg-white p-4 rounded-lg border border-slate-200">
                      <div className="text-xs font-semibold text-emerald-700">{ins.epistemicStatus}</div>
                      <div className="font-medium text-sm">{ins.title}</div>
                      <p className="text-xs text-slate-600">{ins.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "opportunities" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Product Opportunities ({opportunities.length})</h2>
              {opportunities.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No product opportunities scored yet.
                </p>
              ) : (
                opportunities.map((opp) => (
                  <div key={opp.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{opp.title}</h3>
                      <span className="text-sm font-bold text-indigo-700">
                        Score: {opp.priorityScore?.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{opp.problemStatement}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "evaluation" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Evaluation & AI Evidence Log</h2>
              <div className="bg-white p-4 rounded-lg border border-slate-200 text-sm space-y-2">
                <div>Golden Set Records: {evaluation?.goldenSetCount ?? 0}</div>
                <div>Evaluation Runs: {evaluation?.evaluationRuns?.length ?? 0}</div>
                <div>AI Interaction Logs: {evaluation?.aiInteractionLogs?.length ?? 0}</div>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
