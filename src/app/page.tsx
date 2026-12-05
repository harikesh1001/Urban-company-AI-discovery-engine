"use client";

import React, { useCallback, useEffect, useState } from "react";

type TabKey =
  | "evidence"
  | "funnel"
  | "review"
  | "themes"
  | "questions"
  | "opportunities"
  | "evaluation"
  | "copilot";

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
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Ingestion form state
  const [rawContent, setRawContent] = useState("");
  const [sourceKey, setSourceKey] = useState("GOOGLE_PLAY");
  const [sourceUrl, setSourceUrl] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [accessedAt, setAccessedAt] = useState(new Date().toISOString().slice(0, 10));
  const [contextNote, setContextNote] = useState("");
  const [manuallyInspected, setManuallyInspected] = useState(false);
  const [intakeProvenanceTier, setIntakeProvenanceTier] = useState("UNVERIFIED_PUBLIC_CANDIDATE");

  // Golden Set annotation state
  const [goldRecordId, setGoldRecordId] = useState("");
  const [annotatorName, setAnnotatorName] = useState("Lead PM Researcher");
  const [goldFriction, setGoldFriction] = useState("PRICING_SURCHARGES");
  const [goldRel, setGoldRel] = useState("UC_SERVICE_EXPERIENCE_REPORTED");
  const [goldRepeat, setGoldRepeat] = useState("NO_REPEAT_INFORMATION");
  const [goldTier, setGoldTier] = useState("STRAIGHTFORWARD");

  // Read-Only Research Copilot state
  const [copilotQuestion, setCopilotQuestion] = useState("");
  const [copilotAnswer, setCopilotAnswer] = useState<any>(null);
  const [copilotLoading, setCopilotLoading] = useState(false);

  // Review state
  const [reviewerName, setReviewerName] = useState("Lead PM Researcher");
  const [reviewNotes, setReviewNotes] = useState("");

  // Theme form state
  const [themeTitle, setThemeTitle] = useState("");
  const [themeDesc, setThemeDesc] = useState("");
  const [themeSpanKey, setThemeSpanKey] = useState("");
  const [themeDirection, setThemeDirection] = useState<"SUPPORTS_THEME" | "CONTRADICTS_THEME">("SUPPORTS_THEME");

  // Question & Insight form state
  const [questionText, setQuestionText] = useState("");
  const [insightTitle, setInsightTitle] = useState("");
  const [insightObs, setInsightObs] = useState("");
  const [insightSpanKey, setInsightSpanKey] = useState("");

  // Opportunity form state
  const [oppTitle, setOppTitle] = useState("");
  const [oppProblem, setOppProblem] = useState("");
  const [oppSolution, setOppSolution] = useState("");
  const [oppSpanKey, setOppSpanKey] = useState("");
  const [sevScore, setSevScore] = useState(4);
  const [evScore, setEvScore] = useState(4);
  const [repScore, setRepScore] = useState(4);
  const [addrScore, setAddrScore] = useState(4);
  const [feasScore, setFeasScore] = useState(4);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [healthRes, qcRes, recRes, themeRes, qRes, iRes, oppRes, evalRes, analyticsRes] =
        await Promise.all([
          fetch("/api/health").then((r) => r.json()),
          fetch("/api/audit/qc").then((r) => r.json()),
          fetch("/api/records?limit=50").then((r) => r.json()),
          fetch("/api/themes").then((r) => r.json()),
          fetch("/api/questions").then((r) => r.json()),
          fetch("/api/insights").then((r) => r.json()),
          fetch("/api/opportunities").then((r) => r.json()),
          fetch("/api/evaluation").then((r) => r.json()),
          fetch("/api/analytics").then((r) => r.json()),
        ]);

      setReadOnlyMode(Boolean(healthRes.readOnlyPublicMode));
      setQc(qcRes.summary ?? null);
      setRecords(recRes.records ?? []);
      setThemes(themeRes.themes ?? []);
      setQuestions(qRes.questions ?? []);
      setInsights(iRes.insights ?? []);
      setOpportunities(oppRes.opportunities ?? []);
      setEvaluation(evalRes ?? null);
      setAnalytics(analyticsRes?.analytics ?? null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to load discovery workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Helper: flatten selectable (spanId::occurrenceId) pairs from loaded records
  const availableEvidencePairs = records.flatMap((rec) => {
    const firstOcc = rec.occurrences?.[0];
    if (!firstOcc || !rec.evidenceSpans?.length) return [];
    return rec.evidenceSpans.map((span: any) => ({
      key: `${span.id}::${firstOcc.id}`,
      label: `[${rec.provenanceTier}] "${span.exactText.slice(0, 60)}"`,
    }));
  });

  async function handleAction(fn: () => Promise<Response>, successMsg: string) {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fn();
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Action failed");
        return false;
      }
      setStatusMessage(successMsg);
      await loadWorkspace();
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Request error");
      return false;
    }
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "evidence", label: "Evidence Browser & Provenance" },
    { key: "funnel", label: "Evidence Funnel & Runs" },
    { key: "review", label: "Classification Review" },
    { key: "themes", label: "Themes & Versions" },
    { key: "questions", label: "Questions & Insights" },
    { key: "opportunities", label: "Opportunities" },
    { key: "evaluation", label: "Golden Set & Evaluation" },
    { key: "copilot", label: "Research Copilot (Read-Only)" },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-6 max-w-7xl mx-auto">
      <header className="mb-6 border-b border-slate-200 pb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Urban Company Discovery Engine
          </h1>
          <p className="text-sm text-slate-600">
            Provenance-preserving customer friction discovery, hybrid classification, and 90-day repeat opportunity prioritization
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/companion"
            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            Home Care Companion MVP →
          </a>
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

      {statusMessage && (
        <div className="mb-4 p-3 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="mb-4 p-3 rounded bg-red-50 border border-red-300 text-red-900 text-sm">
          {errorMessage}
        </div>
      )}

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
            <div className="space-y-4">
              {!readOnlyMode && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await handleAction(
                      () =>
                        fetch("/api/records", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            rawContent,
                            sourceKey,
                            sourceUrl,
                            publishedAt: publishedAt || undefined,
                            accessedAt: accessedAt || undefined,
                            contextNote: contextNote || undefined,
                            manuallyInspected,
                            provenanceTier: intakeProvenanceTier,
                          }),
                        }),
                      "Record ingested with PII sanitization and provenance."
                    );
                    if (ok) {
                      setRawContent("");
                      setSourceUrl("");
                      setContextNote("");
                      setManuallyInspected(false);
                    }
                  }}
                  className="bg-white p-4 rounded-lg border border-slate-200 space-y-3"
                >
                  <h3 className="font-semibold text-sm">Manual-First Evidence Intake</h3>
                  <textarea
                    value={rawContent}
                    onChange={(e) => setRawContent(e.target.value)}
                    placeholder="Paste exact publicly visible excerpt or interview note (min 15 chars)..."
                    className="w-full border border-slate-300 rounded p-2 text-sm"
                    rows={3}
                    required
                  />
                  <div className="grid sm:grid-cols-3 gap-2 text-sm">
                    <select
                      value={sourceKey}
                      onChange={(e) => setSourceKey(e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1"
                    >
                      <option value="GOOGLE_PLAY">GOOGLE_PLAY</option>
                      <option value="APP_STORE">APP_STORE</option>
                      <option value="REDDIT">REDDIT</option>
                      <option value="CONSUMER_FORUM">CONSUMER_FORUM</option>
                      <option value="YOUTUBE_COMMENTS">YOUTUBE_COMMENTS</option>
                      <option value="TWITTER_X">TWITTER_X</option>
                      <option value="DISCOVERY_INTERVIEW">DISCOVERY_INTERVIEW</option>
                      <option value="SYNTHETIC_HARNESS">SYNTHETIC_HARNESS</option>
                      <option value="OTHER">OTHER</option>
                    </select>
                    <select
                      value={intakeProvenanceTier}
                      onChange={(e) => setIntakeProvenanceTier(e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1"
                    >
                      <option value="UNVERIFIED_PUBLIC_CANDIDATE">UNVERIFIED_PUBLIC_CANDIDATE</option>
                      <option value="VERIFIED_PUBLIC">VERIFIED_PUBLIC (Researcher Verified)</option>
                      <option value="GENUINE_INTERVIEW_NOTE">GENUINE_INTERVIEW_NOTE</option>
                      <option value="RECONSTRUCTED_EXAMPLE">RECONSTRUCTED_EXAMPLE</option>
                      <option value="SYNTHETIC_TEST_FIXTURE">SYNTHETIC_TEST_FIXTURE</option>
                    </select>
                    <input
                      type="url"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      placeholder="Public Source URL (optional)"
                      className="border border-slate-300 rounded px-2 py-1"
                    />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2 text-xs">
                    <label className="flex flex-col gap-1">
                      <span>Publication Date</span>
                      <input type="date" value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} className="border border-slate-300 rounded px-2 py-1" />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span>Date Accessed</span>
                      <input type="date" value={accessedAt} onChange={(e) => setAccessedAt(e.target.value)} className="border border-slate-300 rounded px-2 py-1" />
                    </label>
                    <label className="flex items-center gap-2 pt-4">
                      <input type="checkbox" checked={manuallyInspected} onChange={(e) => setManuallyInspected(e.target.checked)} />
                      <span>Manually inspected source</span>
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={contextNote}
                      onChange={(e) => setContextNote(e.target.value)}
                      placeholder="Short researcher context note (optional)"
                      className="flex-1 border border-slate-300 rounded px-2 py-1 text-sm"
                    />
                    <button
                      type="submit"
                      className="bg-slate-900 text-white px-4 py-1.5 rounded text-sm font-medium"
                    >
                      Submit Intake
                    </button>
                  </div>
                </form>
              )}

              <h2 className="text-lg font-semibold">Evidence Browser ({records.length})</h2>
              {records.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No source records ingested yet.
                </p>
              ) : (
                records.map((rec) => (
                  <div key={rec.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono">
                        {rec.provenanceTier}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                        {rec.domainScope}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-700">
                        Verification: {rec.researcherVerificationStatus}
                      </span>
                      {rec.provenanceTier === "SYNTHETIC_TEST_FIXTURE" && (
                        <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-semibold">
                          SYNTHETIC_TEST_FIXTURE
                        </span>
                      )}
                      <span className="text-slate-500">
                        Occurrences: {rec.occurrences?.length ?? 0} | Spans: {rec.evidenceSpans?.length ?? 0}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800">{rec.sanitizedContent}</p>
                    {rec.occurrences?.[0]?.sourceUrl && (
                      <div className="text-xs text-slate-500 truncate">
                        Source: {rec.occurrences[0].source?.sourceKey} — {rec.occurrences[0].sourceUrl}
                      </div>
                    )}
                    {!readOnlyMode && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() =>
                            handleAction(
                              () =>
                                fetch(`/api/records/${rec.id}/verify`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ provenanceTier: "VERIFIED_PUBLIC" }),
                                }),
                              "Marked record as VERIFIED_PUBLIC."
                            )
                          }
                          className="text-xs px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          Verify Public
                        </button>
                        <button
                          onClick={() =>
                            handleAction(
                              () =>
                                fetch("/api/classify", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ sourceRecordId: rec.id }),
                                }),
                              "Classification completed."
                            )
                          }
                          className="text-xs px-2.5 py-1 rounded bg-indigo-50 text-indigo-800 border border-indigo-200"
                        >
                          Run Classification
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "funnel" && analytics && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Reproducible Evidence Funnel (Excluding Synthetic Fixtures)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">Raw Attempted</div><div className="text-lg font-bold">{analytics.funnel.rawAttempted}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">Unique SourceRecords</div><div className="text-lg font-bold">{analytics.funnel.uniqueSourceRecords}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">Duplicates Linked</div><div className="text-lg font-bold">{analytics.funnel.duplicatesRemoved}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">InstaHelp Excluded</div><div className="text-lg font-bold text-amber-700">{analytics.funnel.instaHelpExcluded}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">Eligible Active</div><div className="text-lg font-bold text-emerald-700">{analytics.funnel.eligibleActiveRecords}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">AI Classified</div><div className="text-lg font-bold">{analytics.funnel.classifiedCount}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">Explicit Repeat / Switch</div><div className="text-lg font-bold">{analytics.funnel.explicitRepeatAccounts} / {analytics.funnel.explicitSwitchingAccounts}</div></div>
                <div className="bg-white p-3 rounded border border-slate-200"><div className="text-xs text-slate-500">Human Reviews / Gold</div><div className="text-lg font-bold">{analytics.funnel.humanReviewedCount} / {analytics.funnel.goldenSetCount}</div></div>
              </div>
              <div className="bg-white p-4 rounded border border-slate-200 text-xs space-y-2">
                <h3 className="font-semibold text-sm">Source Distribution</h3>
                {analytics.distributions.sources.map((s: any) => (
                  <div key={s.sourceKey} className="flex justify-between border-b border-slate-100 py-1">
                    <span className="font-mono">{s.sourceKey}</span>
                    <span>{s.occurrences} occurrences ({s.runs} runs)</span>
                  </div>
                ))}
              </div>
              <div className="bg-white p-4 rounded border border-slate-200 text-xs space-y-2">
                <h3 className="font-semibold text-sm">Recent Collection Runs</h3>
                {analytics.recentRuns.map((run: any) => (
                  <div key={run.id} className="flex justify-between border-b border-slate-100 py-1">
                    <span>{run.sourceKey} · {run.runStatus}</span>
                    <span>Attempted: {run.recordsAttempted} · Accepted: {run.recordsAccepted} · Dups: {run.duplicatesLinked}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "review" && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Classification Review Queue</h2>
              {!readOnlyMode && (
                <div className="bg-white p-3 rounded border border-slate-200 flex flex-wrap gap-2 text-sm">
                  <input
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Reviewer Name"
                    className="border border-slate-300 rounded px-2 py-1"
                  />
                  <input
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Review rationale / notes"
                    className="flex-1 border border-slate-300 rounded px-2 py-1"
                  />
                </div>
              )}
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
                            {cls.classificationSource} ({cls.modelIdentifier})
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                            Status: {cls.reviewStatus}
                          </span>
                          <span className="text-slate-500">
                            Confidence: {cls.confidenceScore ?? "null (fallback)"}
                          </span>
                        </div>
                        <p className="text-sm text-slate-800">{rec.sanitizedContent}</p>
                        <pre className="text-xs bg-slate-50 p-2 rounded overflow-x-auto">
                          {JSON.stringify(cls.aspectTagsJson, null, 2)}
                        </pre>
                        {!readOnlyMode && (
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleAction(
                                  () =>
                                    fetch(`/api/classifications/${cls.id}/review`, {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        reviewerName,
                                        decision: "APPROVED_AS_IS",
                                        notes: reviewNotes || "Approved via researcher console.",
                                      }),
                                    }),
                                  "Classification approved."
                                )
                              }
                              className="text-xs px-3 py-1 rounded bg-emerald-600 text-white"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() =>
                                handleAction(
                                  () =>
                                    fetch(`/api/classifications/${cls.id}/review`, {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({
                                        reviewerName,
                                        decision: "REJECTED_OVERREACH",
                                        notes: reviewNotes || "Rejected via researcher console.",
                                      }),
                                    }),
                                  "Classification rejected."
                                )
                              }
                              className="text-xs px-3 py-1 rounded bg-red-600 text-white"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          )}

          {activeTab === "themes" && (
            <div className="space-y-4">
              {!readOnlyMode && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const [evidenceSpanId, sourceOccurrenceId] = themeSpanKey.split("::");
                    if (!evidenceSpanId || !sourceOccurrenceId) {
                      setErrorMessage("Select an evidence span to link to this theme.");
                      return;
                    }
                    const ok = await handleAction(
                      () =>
                        fetch("/api/themes", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            title: themeTitle,
                            description: themeDesc,
                            epistemicStatus: "EXPLORATORY_DISCOVERY",
                            evidenceLinks: [
                              {
                                evidenceSpanId,
                                sourceOccurrenceId,
                                directionOrRole: themeDirection,
                                note: "Linked via Themes tab",
                              },
                            ],
                          }),
                        }),
                      "Research theme and ThemeEvidence created."
                    );
                    if (ok) {
                      setThemeTitle("");
                      setThemeDesc("");
                    }
                  }}
                  className="bg-white p-4 rounded-lg border border-slate-200 space-y-2"
                >
                  <h3 className="font-semibold text-sm">Create Research Theme</h3>
                  <input
                    value={themeTitle}
                    onChange={(e) => setThemeTitle(e.target.value)}
                    placeholder="Theme title"
                    className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                    required
                  />
                  <textarea
                    value={themeDesc}
                    onChange={(e) => setThemeDesc(e.target.value)}
                    placeholder="Theme definition (min 10 chars)..."
                    className="w-full border border-slate-300 rounded p-2 text-sm"
                    rows={2}
                    required
                  />
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={themeSpanKey}
                      onChange={(e) => setThemeSpanKey(e.target.value)}
                      className="flex-1 border border-slate-300 rounded px-2 py-1 text-sm"
                    >
                      <option value="">Select Evidence Span...</option>
                      {availableEvidencePairs.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={themeDirection}
                      onChange={(e) => setThemeDirection(e.target.value as any)}
                      className="border border-slate-300 rounded px-2 py-1 text-sm"
                    >
                      <option value="SUPPORTS_THEME">SUPPORTS_THEME</option>
                      <option value="CONTRADICTS_THEME">CONTRADICTS_THEME</option>
                    </select>
                    <button type="submit" className="bg-slate-900 text-white px-4 py-1 rounded text-sm">
                      Create Theme
                    </button>
                  </div>
                </form>
              )}

              <h2 className="text-lg font-semibold">Themes & Version History ({themes.length})</h2>
              {themes.length === 0 ? (
                <p className="text-sm text-slate-500 bg-white p-4 rounded border border-slate-200">
                  No themes synthesized yet.
                </p>
              ) : (
                themes.map((t) => (
                  <div key={t.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">{t.title}</h3>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100">
                        {t.researchLane} · {t.lifecycleState}
                      </span>
                    </div>
                    {t.versions?.[0] && (
                      <div className="text-sm text-slate-700">
                        <div>v{t.versions[0].versionNumber}: {t.versions[0].definitionSnapshot}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          Linked Evidence: {t.versions[0].themeEvidence?.length ?? 0}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "questions" && (
            <div className="space-y-4">
              {!readOnlyMode && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const ok = await handleAction(
                        () =>
                          fetch("/api/questions", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ questionText, status: "UNINVESTIGATED" }),
                          }),
                        "Research question created."
                      );
                      if (ok) setQuestionText("");
                    }}
                    className="bg-white p-4 rounded-lg border border-slate-200 space-y-2"
                  >
                    <h3 className="font-semibold text-sm">Create Research Question</h3>
                    <input
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="Question (min 10 chars)..."
                      className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                      required
                    />
                    <button type="submit" className="bg-slate-900 text-white px-3 py-1 rounded text-sm">
                      Add Question
                    </button>
                  </form>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const [evidenceSpanId, sourceOccurrenceId] = insightSpanKey.split("::");
                      if (!evidenceSpanId || !sourceOccurrenceId) {
                        setErrorMessage("Select an evidence span for the insight.");
                        return;
                      }
                      const ok = await handleAction(
                        () =>
                          fetch("/api/insights", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              title: insightTitle,
                              directObservationSummary: insightObs,
                              epistemicStatus: "EXPLORATORY_DISCOVERY",
                              evidenceLinks: [
                                {
                                  evidenceSpanId,
                                  sourceOccurrenceId,
                                  directionOrRole: "SUPPORTING_EVIDENCE",
                                  epistemicClaimBasis: "DIRECT_OBSERVATION",
                                  note: "Linked via UI",
                                },
                              ],
                            }),
                          }),
                        "Research insight and InsightEvidence created."
                      );
                      if (ok) {
                        setInsightTitle("");
                        setInsightObs("");
                      }
                    }}
                    className="bg-white p-4 rounded-lg border border-slate-200 space-y-2"
                  >
                    <h3 className="font-semibold text-sm">Create Research Insight</h3>
                    <input
                      value={insightTitle}
                      onChange={(e) => setInsightTitle(e.target.value)}
                      placeholder="Insight title"
                      className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                      required
                    />
                    <input
                      value={insightObs}
                      onChange={(e) => setInsightObs(e.target.value)}
                      placeholder="Direct observation summary (min 10 chars)..."
                      className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                      required
                    />
                    <select
                      value={insightSpanKey}
                      onChange={(e) => setInsightSpanKey(e.target.value)}
                      className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                    >
                      <option value="">Select Evidence Span...</option>
                      {availableEvidencePairs.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="bg-slate-900 text-white px-3 py-1 rounded text-sm">
                      Create Insight
                    </button>
                  </form>
                </div>
              )}

              <h2 className="text-lg font-semibold">
                Research Questions ({questions.length}) & Insights ({insights.length})
              </h2>
              {questions.map((q) => (
                <div key={q.id} className="bg-white p-4 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">{q.evidenceStatus}</div>
                  <div className="font-medium text-sm">{q.questionText}</div>
                </div>
              ))}
              {insights.map((ins) => (
                <div key={ins.id} className="bg-white p-4 rounded-lg border border-slate-200 space-y-1">
                  <div className="text-xs font-semibold text-emerald-700">
                    {ins.researchLane} · {ins.status} · Linked Evidence: {ins.insightEvidence?.length ?? 0}
                  </div>
                  <div className="font-medium text-sm">{ins.title}</div>
                  <p className="text-xs text-slate-700">{ins.directObservationSummary}</p>
                  <p className="text-xs text-slate-500">Limitations: {ins.unknownsAndLimitations}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "opportunities" && (
            <div className="space-y-4">
              {!readOnlyMode && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const [evidenceSpanId, sourceOccurrenceId] = oppSpanKey.split("::");
                    if (!evidenceSpanId || !sourceOccurrenceId) {
                      setErrorMessage("Select an evidence span for the opportunity.");
                      return;
                    }
                    const ok = await handleAction(
                      () =>
                        fetch("/api/opportunities", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            title: oppTitle,
                            problemStatement: oppProblem,
                            proposedSolution: oppSolution,
                            epistemicStatus: "EXPLORATORY_DISCOVERY",
                            severityScore: Number(sevScore),
                            evidenceStrengthScore: Number(evScore),
                            repeatImpactScore: Number(repScore),
                            addressabilityScore: Number(addrScore),
                            feasibilityScore: Number(feasScore),
                            evidenceLinks: [
                              {
                                evidenceSpanId,
                                sourceOccurrenceId,
                                directionOrRole: "SUPPORTING_EVIDENCE",
                                note: "Linked via Opportunities tab",
                              },
                            ],
                          }),
                        }),
                      "Product opportunity and OpportunityEvidence created."
                    );
                    if (ok) {
                      setOppTitle("");
                      setOppProblem("");
                      setOppSolution("");
                    }
                  }}
                  className="bg-white p-4 rounded-lg border border-slate-200 space-y-2"
                >
                  <h3 className="font-semibold text-sm">Create Product Opportunity (Zero-Discount Digital)</h3>
                  <input
                    value={oppTitle}
                    onChange={(e) => setOppTitle(e.target.value)}
                    placeholder="Opportunity title"
                    className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                    required
                  />
                  <input
                    value={oppProblem}
                    onChange={(e) => setOppProblem(e.target.value)}
                    placeholder="Problem statement (min 10 chars)..."
                    className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                    required
                  />
                  <input
                    value={oppSolution}
                    onChange={(e) => setOppSolution(e.target.value)}
                    placeholder="Proposed customer-side digital solution (min 10 chars)..."
                    className="w-full border border-slate-300 rounded px-2 py-1 text-sm"
                    required
                  />
                  <div className="grid grid-cols-5 gap-2 text-xs">
                    <label>Severity <input type="number" min={1} max={5} value={sevScore} onChange={(e) => setSevScore(Number(e.target.value))} className="w-full border rounded px-1" /></label>
                    <label>Evidence <input type="number" min={1} max={5} value={evScore} onChange={(e) => setEvScore(Number(e.target.value))} className="w-full border rounded px-1" /></label>
                    <label>Repeat <input type="number" min={1} max={5} value={repScore} onChange={(e) => setRepScore(Number(e.target.value))} className="w-full border rounded px-1" /></label>
                    <label>Address. <input type="number" min={1} max={5} value={addrScore} onChange={(e) => setAddrScore(Number(e.target.value))} className="w-full border rounded px-1" /></label>
                    <label>Feasib. <input type="number" min={1} max={5} value={feasScore} onChange={(e) => setFeasScore(Number(e.target.value))} className="w-full border rounded px-1" /></label>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={oppSpanKey}
                      onChange={(e) => setOppSpanKey(e.target.value)}
                      className="flex-1 border border-slate-300 rounded px-2 py-1 text-sm"
                    >
                      <option value="">Select Evidence Span...</option>
                      {availableEvidencePairs.map((p) => (
                        <option key={p.key} value={p.key}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="bg-slate-900 text-white px-4 py-1 rounded text-sm">
                      Create Opportunity
                    </button>
                  </div>
                </form>
              )}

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
                        Score: {opp.calculatedPriorityScore?.toFixed(2)} / 100
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Status: {opp.status} · Linked Evidence: {opp.opportunityEvidence?.length ?? 0}
                    </div>
                    <p className="text-xs text-slate-700">{opp.problemStatement}</p>
                    <p className="text-xs text-slate-600">Solution: {opp.proposedSolution}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "evaluation" && (
            <div className="space-y-4">
              {!readOnlyMode && (
                <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
                  <h3 className="font-semibold text-sm">Annotate Golden Set Record (Single-Annotator Baseline)</h3>
                  <div className="grid sm:grid-cols-3 gap-2 text-sm">
                    <select
                      value={goldRecordId}
                      onChange={(e) => setGoldRecordId(e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1"
                    >
                      <option value="">Select SourceRecord...</option>
                      {records.map((r) => (
                        <option key={r.id} value={r.id}>
                          [{r.provenanceTier}] {r.sanitizedContent.slice(0, 50)}
                        </option>
                      ))}
                    </select>
                    <input
                      value={annotatorName}
                      onChange={(e) => setAnnotatorName(e.target.value)}
                      placeholder="Annotator Name"
                      className="border border-slate-300 rounded px-2 py-1"
                    />
                    <select
                      value={goldTier}
                      onChange={(e) => setGoldTier(e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1"
                    >
                      <option value="STRAIGHTFORWARD">STRAIGHTFORWARD</option>
                      <option value="AMBIGUOUS">AMBIGUOUS</option>
                      <option value="HARD_COUNTER_EXAMPLE">HARD_COUNTER_EXAMPLE</option>
                    </select>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2 text-sm">
                    <select value={goldFriction} onChange={(e) => setGoldFriction(e.target.value)} className="border border-slate-300 rounded px-2 py-1">
                      <option value="PRICING_SURCHARGES">PRICING_SURCHARGES</option>
                      <option value="SERVICE_QUALITY">SERVICE_QUALITY</option>
                      <option value="TIMING_DELAYS">TIMING_DELAYS</option>
                      <option value="PROFESSIONAL_CONDUCT">PROFESSIONAL_CONDUCT</option>
                      <option value="APP_UX">APP_UX</option>
                      <option value="WARRANTY_SUPPORT">WARRANTY_SUPPORT</option>
                      <option value="NONE_OR_PRAISE">NONE_OR_PRAISE</option>
                    </select>
                    <select value={goldRel} onChange={(e) => setGoldRel(e.target.value)} className="border border-slate-300 rounded px-2 py-1">
                      <option value="UC_SERVICE_EXPERIENCE_REPORTED">UC_SERVICE_EXPERIENCE_REPORTED</option>
                      <option value="CONFIRMED_UC_CUSTOMER">CONFIRMED_UC_CUSTOMER</option>
                      <option value="GENERAL_HOME_SERVICES_EXPERIENCE">GENERAL_HOME_SERVICES_EXPERIENCE</option>
                    </select>
                    <select value={goldRepeat} onChange={(e) => setGoldRepeat(e.target.value)} className="border border-slate-300 rounded px-2 py-1">
                      <option value="NO_REPEAT_INFORMATION">NO_REPEAT_INFORMATION</option>
                      <option value="EXPLICIT_NON_RETURN_REPORTED">EXPLICIT_NON_RETURN_REPORTED</option>
                      <option value="REPEAT_BOOKING_EXPLICITLY_REPORTED">REPEAT_BOOKING_EXPLICITLY_REPORTED</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() =>
                        handleAction(
                          () =>
                            fetch("/api/evaluation", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "ANNOTATE",
                                sourceRecordId: goldRecordId,
                                annotatorName,
                                expectedFrictionCategory: goldFriction,
                                expectedRelationshipType: goldRel,
                                expectedRepeatBehavior: goldRepeat,
                                difficultyTier: goldTier,
                              }),
                            }),
                          "Golden Set annotation saved."
                        )
                      }
                      className="bg-slate-900 text-white px-3 py-1 rounded text-sm"
                    >
                      Save Golden Annotation
                    </button>
                    <button
                      onClick={() =>
                        handleAction(
                          () =>
                            fetch("/api/evaluation", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "RUN_EVALUATION",
                                datasetScope: "GENUINE_PUBLIC_GOLD_SET",
                              }),
                            }),
                          "Evaluation run completed on genuine Golden Set."
                        )
                      }
                      className="bg-indigo-700 text-white px-3 py-1 rounded text-sm"
                    >
                      Run Genuine Gold Evaluation
                    </button>
                  </div>
                </div>
              )}

              <h2 className="text-lg font-semibold">Golden Set, Evaluation & AI Evidence Log</h2>
              <div className="bg-white p-4 rounded-lg border border-slate-200 text-sm space-y-2">
                <div>Golden Set Records: {evaluation?.goldenSetCount ?? 0} (Target ~20)</div>
                <div>Evaluation Runs: {evaluation?.evaluationRuns?.length ?? 0}</div>
                <div>AI Interaction Logs: {evaluation?.aiInteractionLogs?.length ?? 0}</div>
              </div>
              {evaluation?.evaluationRuns?.map((run: any) => (
                <div key={run.id} className="bg-white p-4 rounded border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold">
                    {run.datasetScope} · n={run.totalEvaluatedRecords} · Span Integrity: {(run.spanIntegrityRate * 100).toFixed(1)}% · MacroF1: {run.macroF1 ?? "Suppressed (small n)"}
                  </div>
                  <div className="text-amber-800">{run.sampleLimitationNotes}</div>
                  <div>Disagreements / Errors: {run.results?.filter((r: any) => r.isMeaningfulError).length ?? 0}</div>
                </div>
              ))}
              {evaluation?.aiInteractionLogs?.map((log: any) => (
                <div key={log.id} className="bg-white p-3 rounded border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold">
                    {log.promptType} · {log.modelUsed} · {log.classificationSource}
                  </div>
                  <div className="text-slate-500">
                    HTTP {log.httpStatus} · {log.executionTimeMs}ms · {log.promptVersion}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "copilot" && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3">
                <h2 className="text-lg font-semibold">Read-Only Research Copilot</h2>
                <p className="text-xs text-slate-600">
                  Answers strictly from VERIFIED_PUBLIC and GENUINE_INTERVIEW_NOTE records. Excludes synthetic fixtures and unverified candidates.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    "What do UC customers report after completing a service?",
                    "What reasons are explicitly reported for choosing another provider?",
                    "What evidence contradicts our leading hypothesis?",
                  ].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setCopilotQuestion(preset)}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setCopilotLoading(true);
                    setErrorMessage(null);
                    try {
                      const res = await fetch("/api/copilot", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ question: copilotQuestion }),
                      });
                      const data = await res.json();
                      if (!res.ok) {
                        setErrorMessage(data.error ?? "Copilot query failed");
                      } else {
                        setCopilotAnswer(data.answer);
                      }
                    } finally {
                      setCopilotLoading(false);
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={copilotQuestion}
                    onChange={(e) => setCopilotQuestion(e.target.value)}
                    placeholder="Ask a research question..."
                    className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm"
                    required
                  />
                  <button
                    type="submit"
                    disabled={copilotLoading}
                    className="bg-slate-900 text-white px-4 py-1.5 rounded text-sm font-medium"
                  >
                    {copilotLoading ? "Querying..." : "Ask Copilot"}
                  </button>
                </form>
              </div>

              {copilotAnswer && (
                <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Sample Size: n={copilotAnswer.sampleSize}</span>
                    <span>Model: {copilotAnswer.modelUsed}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-xs uppercase text-slate-500">Interpretation (Separated from Observation)</h3>
                    <p className="mt-1 whitespace-pre-wrap">{copilotAnswer.interpretation}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-xs uppercase text-slate-500">
                      Direct Observations ({copilotAnswer.directObservations?.length ?? 0})
                    </h3>
                    <ul className="list-disc pl-5 text-xs space-y-1 mt-1">
                      {copilotAnswer.directObservations?.map((c: any) => (
                        <li key={c.sourceOccurrenceId}>
                          <span className="font-mono">[{c.provenanceTier}]</span> &ldquo;{c.excerpt}&rdquo; ({c.sourceKey})
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-xs uppercase text-slate-500">
                      Counterevidence ({copilotAnswer.counterevidence?.length ?? 0})
                    </h3>
                    <ul className="list-disc pl-5 text-xs space-y-1 mt-1">
                      {copilotAnswer.counterevidence?.map((c: any) => (
                        <li key={c.sourceOccurrenceId}>
                          <span className="font-mono">[{c.provenanceTier}]</span> &ldquo;{c.excerpt}&rdquo; ({c.sourceKey})
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-xs text-amber-800 bg-amber-50 p-2 rounded">
                    <strong>Limitations:</strong> {copilotAnswer.limitations?.join(" ")}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
