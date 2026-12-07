"use client";

import React, { useState } from "react";

interface EvidenceCollectionSectionProps {
  analytics: any;
  readOnlyMode: boolean;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
}

export function EvidenceCollectionSection({
  analytics,
  readOnlyMode,
  onAction,
}: EvidenceCollectionSectionProps) {
  const [rawContent, setRawContent] = useState("");
  const [sourceKey, setSourceKey] = useState("GOOGLE_PLAY");
  const [sourceUrl, setSourceUrl] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [accessedAt, setAccessedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [contextNote, setContextNote] = useState("");
  const [manuallyInspected, setManuallyInspected] = useState(false);
  const [provenanceTier, setProvenanceTier] = useState(
    "UNVERIFIED_PUBLIC_CANDIDATE"
  );
  const [runFilterSource, setRunFilterSource] = useState("");
  const [collectStatus, setCollectStatus] = useState<{
    redditConfigured: boolean;
    youtubeConfigured: boolean;
    multiMarketPreview: any;
  } | null>(null);

  React.useEffect(() => {
    fetch("/api/collect")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setCollectStatus(d);
      })
      .catch(() => {});
  }, []);

  const rawSources: any[] = analytics?.distributions?.sources ?? [];
  const primarySources = rawSources.filter(
    (s) => s.sourceKey === "GOOGLE_PLAY" || s.sourceKey === "APP_STORE"
  );
  const redditSource = rawSources.find((s) => s.sourceKey === "REDDIT");
  const allRuns: any[] = analytics?.recentRuns ?? [];
  const runs = runFilterSource
    ? allRuns.filter((r) => r.sourceKey === runFilterSource)
    : allRuns;
  const funnel = analytics?.funnel ?? {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Evidence Collector
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Verified empirical evidence sources, deduplicated corpus totals, and collection run history.
        </p>
      </div>

      {/* Primary Collected Sources */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {primarySources.map((src) => (
          <div
            key={src.sourceKey}
            className="bg-white p-5 rounded-xl border border-slate-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-600">
                {src.sourceKey}
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700">
                Collected Empirical Source
              </span>
            </div>
            <div className="text-base font-semibold text-slate-900 mt-1">
              {src.name}
            </div>
            <div className="text-xs text-slate-600 mt-2">
              <strong>{src.occurrences}</strong> persisted occurrences across{" "}
              <strong>{src.runs}</strong> collection runs
            </div>
          </div>
        ))}
      </section>

      {/* Corpus & Collection Quality */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Eligible Empirical Corpus</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {funnel.eligibleActiveRecords ?? 0} records
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {funnel.evidenceSpanCount ?? 0} verbatim EvidenceSpans extracted
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="text-xs text-slate-500">Collection Success Rate</div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {funnel.collectionSuccessRatePct ?? 0}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {funnel.retrievalFailures && funnel.retrievalFailures > 0
              ? `${funnel.retrievalFailures} failed runs • `
              : "All collection runs completed • "}
            {funnel.duplicateRatePct ?? 0}% duplicate rate
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1.5">
          <div className="text-xs font-semibold text-slate-800">
            Connector Scope &amp; Limitations
          </div>
          <div className="text-xs text-slate-600">
            Reddit: {redditSource?.occurrences ?? 0} exploratory occurrences (connector{" "}
            <span className="font-semibold">
              {collectStatus?.redditConfigured ? "Configured" : "Not configured for bulk sync"}
            </span>
            )
          </div>
          <div className="text-xs text-slate-600">
            Synthetic scenarios ({funnel.syntheticScenarioCount ?? 12}) are isolated from empirical totals.
          </div>
        </div>
      </section>

      {/* Run History Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Collection Runs
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={runFilterSource}
              onChange={(e) => setRunFilterSource(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">All Sources</option>
              <option value="GOOGLE_PLAY">GOOGLE_PLAY</option>
              <option value="APP_STORE">APP_STORE</option>
              <option value="REDDIT">REDDIT</option>
              <option value="SYNTHETIC_HARNESS">SYNTHETIC_HARNESS</option>
            </select>
            <span className="text-xs text-slate-500">
              Showing {runs.length} runs
            </span>
          </div>
        </div>
        {runs.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No collection runs found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Attempted</th>
                  <th className="px-4 py-3">Accepted</th>
                  <th className="px-4 py-3">Duplicates</th>
                  <th className="px-4 py-3">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {runs.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {r.sourceKey}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          r.runStatus === "SUCCEEDED"
                            ? "bg-emerald-50 text-emerald-700"
                            : r.runStatus.startsWith("PARTIAL")
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                        }`}
                      >
                        {r.runStatus}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {r.recordsAttempted}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {r.recordsAccepted}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {r.duplicatesLinked}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {new Date(r.startedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Manual Intake */}
      <section className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900 mb-1">
          Manual Public Evidence Intake
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          {readOnlyMode
            ? "Disabled in Read-Only Public Mode. Run locally with READ_ONLY_PUBLIC_MODE=false to ingest new manual public records."
            : "Ingest verified or candidate public customer evidence with canonical URL and timestamps."}
        </p>
        {!readOnlyMode && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await onAction(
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
                      provenanceTier,
                    }),
                  }),
                "Public evidence record ingested."
              );
              if (ok) {
                setRawContent("");
                setSourceUrl("");
                setContextNote("");
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={sourceKey}
                onChange={(e) => setSourceKey(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="GOOGLE_PLAY">Google Play</option>
                <option value="APPLE_APP_STORE">Apple App Store</option>
                <option value="REDDIT">Reddit</option>
                <option value="MANUAL_RESEARCH">Manual Research</option>
              </select>
              <input
                type="url"
                required
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="Canonical source URL (https://...)"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg sm:col-span-2"
              />
            </div>
            <textarea
              required
              rows={3}
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              placeholder="Paste exact public customer feedback text..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="date"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="date"
                value={accessedAt}
                onChange={(e) => setAccessedAt(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={provenanceTier}
                onChange={(e) => setProvenanceTier(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="UNVERIFIED_PUBLIC_CANDIDATE">
                  UNVERIFIED_PUBLIC_CANDIDATE
                </option>
                <option value="VERIFIED_PUBLIC">VERIFIED_PUBLIC</option>
              </select>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={manuallyInspected}
                  onChange={(e) => setManuallyInspected(e.target.checked)}
                />
                Manually inspected &amp; verified against source URL
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Ingest Record
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
