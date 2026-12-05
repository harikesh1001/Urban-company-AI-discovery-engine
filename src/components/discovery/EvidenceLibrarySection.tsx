"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ExternalLink, X, ChevronLeft, ChevronRight } from "lucide-react";

interface EvidenceLibrarySectionProps {
  readOnlyMode: boolean;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
}

export function EvidenceLibrarySection({
  readOnlyMode,
  onAction,
}: EvidenceLibrarySectionProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sourceKey, setSourceKey] = useState("");
  const [provenanceTier, setProvenanceTier] = useState("");
  const [domainScope, setDomainScope] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  const fetchRecords = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "20",
      });
      if (search.trim()) params.set("search", search.trim());
      if (sourceKey) params.set("sourceKey", sourceKey);
      if (provenanceTier) params.set("provenanceTier", provenanceTier);
      if (domainScope) params.set("domainScope", domainScope);

      const res = await fetch(`/api/records?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load evidence records");
      const data = await res.json();
      setRecords(data.records ?? []);
      setTotalCount(data.totalCount ?? data.records?.length ?? 0);
      setTotalPages(data.totalPages ?? 1);
      setPage(data.page ?? targetPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load library");
    } finally {
      setLoading(false);
    }
  }, [search, sourceKey, provenanceTier, domainScope]);

  useEffect(() => {
    void fetchRecords(1);
  }, [fetchRecords]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Evidence Library
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Search, filter, and inspect empirical customer records with exact EvidenceSpans and source provenance.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sanitized content..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={sourceKey}
          onChange={(e) => setSourceKey(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Sources</option>
          <option value="GOOGLE_PLAY">Google Play</option>
          <option value="APPLE_APP_STORE">Apple App Store</option>
          <option value="REDDIT">Reddit</option>
          <option value="MANUAL_RESEARCH">Manual Research</option>
        </select>
        <select
          value={provenanceTier}
          onChange={(e) => setProvenanceTier(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Provenance Tiers</option>
          <option value="VERIFIED_PUBLIC">VERIFIED_PUBLIC</option>
          <option value="UNVERIFIED_PUBLIC_CANDIDATE">
            UNVERIFIED_PUBLIC_CANDIDATE
          </option>
          <option value="SYNTHETIC_TEST_FIXTURE">SYNTHETIC_TEST_FIXTURE</option>
        </select>
        <select
          value={domainScope}
          onChange={(e) => setDomainScope(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Scopes</option>
          <option value="URBAN_COMPANY_SPECIFIC">UC Specific</option>
          <option value="BROADER_HOME_SERVICES_CONTEXT">Broader Context</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing {records.length} of <strong>{totalCount}</strong> matching records
          </span>
          <span>
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No records matched your current filters. Clear filters to browse all empirical records.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Provenance</th>
                  <th className="px-4 py-3">Excerpt</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => {
                  const sourceName =
                    rec.occurrences?.[0]?.source?.sourceKey ?? "UNKNOWN";
                  const cls = rec.classifications?.[0];
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {sourceName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                            rec.provenanceTier === "VERIFIED_PUBLIC"
                              ? "bg-emerald-50 text-emerald-700"
                              : rec.provenanceTier === "SYNTHETIC_TEST_FIXTURE"
                                ? "bg-purple-50 text-purple-700"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {rec.provenanceTier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 max-w-md truncate">
                        {rec.sanitizedContent}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {cls ? (
                          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                            {cls.reviewStatus}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unclassified</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(rec)}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => void fetchRecords(page - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => void fetchRecords(page + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white text-slate-700 disabled:opacity-40"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Detail Drawer */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSelectedRecord(null)}
          />
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl overflow-y-auto p-6 z-10 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600">
                  {selectedRecord.provenanceTier}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Evidence Record Detail
                </h2>
                <div className="text-xs text-slate-500 mt-0.5">
                  ID: {selectedRecord.id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1.5">
                Sanitized Content
              </div>
              <p className="text-sm text-slate-800 whitespace-pre-wrap bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                {selectedRecord.sanitizedContent}
              </p>
            </div>

            {selectedRecord.evidenceSpans?.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Extracted EvidenceSpans ({selectedRecord.evidenceSpans.length})
                </div>
                <div className="space-y-2">
                  {selectedRecord.evidenceSpans.map((span: any) => (
                    <div
                      key={span.id}
                      className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-950"
                    >
                      <span className="font-semibold">{span.spanType}:</span>{" "}
                      &ldquo;{span.exactText}&rdquo;
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1.5">
                Source Occurrences ({selectedRecord.occurrences?.length ?? 0})
              </div>
              <div className="space-y-2">
                {(selectedRecord.occurrences ?? []).map((occ: any) => (
                  <div
                    key={occ.id}
                    className="p-2.5 rounded-lg border border-slate-200 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {occ.source?.name ?? occ.source?.sourceKey}
                    </div>
                    {occ.sourceUrl && (
                      <a
                        href={occ.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-600 hover:underline break-all"
                      >
                        {occ.sourceUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {!readOnlyMode && (
              <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                {!selectedRecord.classifications?.length && (
                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        () =>
                          fetch("/api/classify", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              sourceRecordId: selectedRecord.id,
                            }),
                          }),
                        "Record classified."
                      )
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    Run AI Classification
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
