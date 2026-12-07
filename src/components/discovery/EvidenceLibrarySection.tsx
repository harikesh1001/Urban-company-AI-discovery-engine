"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ExternalLink, X, ChevronLeft, ChevronRight } from "lucide-react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

const evidenceQueryCache = new Map<string, any>();

interface EvidenceLibrarySectionProps {
  readOnlyMode: boolean;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
}

const SAVED_VIEWS: Array<{
  id: string;
  label: string;
  apply: () => Record<string, string>;
}> = [
  { id: "all", label: "All evidence", apply: () => ({}) },
  { id: "recent", label: "Recent evidence", apply: () => ({ sortBy: "newest" }) },
  { id: "unreviewed", label: "Unreviewed evidence", apply: () => ({ hasClassification: "true", reviewStatus: "PENDING" }) },
  { id: "negative", label: "Negative customer experiences", apply: () => ({ sentiment: "NEGATIVE" }) },
  { id: "positive", label: "Positive customer experiences", apply: () => ({ sentiment: "POSITIVE" }) },
  { id: "service_specific", label: "Service-specific feedback", apply: () => ({ domainScope: "URBAN_COMPANY_SPECIFIC" }) },
  { id: "app", label: "App experience", apply: () => ({ frictionCategory: "APP_CHATBOT_UX" }) },
  { id: "pricing", label: "Pricing & payment", apply: () => ({ frictionCategory: "PRICING_SURCHARGES" }) },
  { id: "support", label: "Customer support", apply: () => ({ frictionCategory: "SUPPORT_REFUND" }) },
  { id: "post_service", label: "Post-service experience", apply: () => ({ journeyStage: "POST_SERVICE_RECOVERY" }) },
];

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

  const [activeView, setActiveView] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sourceKey, setSourceKey] = useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [sentiment, setSentiment] = useState("");
  const [frictionCategory, setFrictionCategory] = useState("");
  const [journeyStage, setJourneyStage] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");
  const [hasClassification, setHasClassification] = useState("");
  const [provenanceTier, setProvenanceTier] = useState("");
  const [domainScope, setDomainScope] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [year, setYear] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const applySavedView = (viewId: string) => {
    const view = SAVED_VIEWS.find((v) => v.id === viewId);
    if (!view) return;
    setActiveView(viewId);
    const preset = view.apply();
    setSourceKey(preset.sourceKey ?? "");
    setServiceCategory(preset.serviceCategory ?? "");
    setSentiment(preset.sentiment ?? "");
    setFrictionCategory(preset.frictionCategory ?? "");
    setJourneyStage(preset.journeyStage ?? "");
    setReviewStatus(preset.reviewStatus ?? "");
    setHasClassification(preset.hasClassification ?? "");
    setProvenanceTier(preset.provenanceTier ?? "");
    setDomainScope(preset.domainScope ?? "");
    setEligibility(preset.eligibility ?? "");
    setYear(preset.year ?? "");
    setSortBy((preset.sortBy as "newest" | "oldest") ?? "newest");
  };

  const fetchRecords = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: "20",
          sortBy,
        });
        if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
        if (sourceKey) params.set("sourceKey", sourceKey);
        if (serviceCategory) params.set("serviceCategory", serviceCategory);
        if (sentiment) params.set("sentiment", sentiment);
        if (frictionCategory) params.set("frictionCategory", frictionCategory);
        if (journeyStage) params.set("journeyStage", journeyStage);
        if (reviewStatus) params.set("reviewStatus", reviewStatus);
        if (hasClassification) params.set("hasClassification", hasClassification);
        if (provenanceTier) params.set("provenanceTier", provenanceTier);
        if (domainScope) params.set("domainScope", domainScope);
        if (eligibility) params.set("eligibility", eligibility);
        if (year) params.set("year", year);

        const queryKey = params.toString();
        const cached = evidenceQueryCache.get(queryKey);
        if (cached) {
          setRecords(cached.records ?? []);
          setTotalCount(cached.totalCount ?? 0);
          setTotalPages(cached.totalPages ?? 1);
          setPage(cached.page ?? targetPage);
          setLoading(false);
          clearTimeout(timeout);
          return;
        }

        const res = await fetch(`/api/records?${queryKey}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Failed to load evidence records");
        const data = await res.json();
        evidenceQueryCache.set(queryKey, data);
        setRecords(data.records ?? []);
        setTotalCount(data.totalCount ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setPage(data.page ?? targetPage);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        clearTimeout(timeout);
        setLoading(false);
      }
    },
    [
      debouncedSearch,
      sourceKey,
      serviceCategory,
      sentiment,
      frictionCategory,
      journeyStage,
      reviewStatus,
      hasClassification,
      provenanceTier,
      domainScope,
      eligibility,
      year,
      sortBy,
    ]
  );

  useEffect(() => {
    void fetchRecords(1);
  }, [fetchRecords]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Evidence Explorer
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Server-filtered, paginated repository of empirical customer records, exact EvidenceSpans, and provenance links. (Country/city filters are omitted because location metadata is not populated on public records.)
        </p>
      </div>

      {/* Saved Views */}
      <div className="flex flex-wrap gap-1.5">
        {SAVED_VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => applySavedView(v.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeView === v.id
                ? "bg-indigo-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Debounced search across sanitized content..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={sourceKey}
          onChange={(e) => setSourceKey(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Sources</option>
          <option value="GOOGLE_PLAY">Google Play</option>
          <option value="APPLE_APP_STORE">Apple App Store</option>
          <option value="REDDIT">Reddit</option>
          <option value="MANUAL_RESEARCH">Manual Research</option>
        </select>
        <select
          value={serviceCategory}
          onChange={(e) => setServiceCategory(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Service Categories</option>
          <option value="AC_APPLIANCE">AC &amp; Appliances</option>
          <option value="HOME_CLEANING">Home Cleaning</option>
          <option value="SALON_SPA">Salon &amp; Spa</option>
          <option value="REPAIR_MAINTENANCE">Repairs &amp; Maintenance</option>
          <option value="MULTI_CATEGORY">Multi-Category</option>
        </select>
        <select
          value={sentiment}
          onChange={(e) => setSentiment(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Sentiments (Classified)</option>
          <option value="NEGATIVE">Negative</option>
          <option value="POSITIVE">Positive</option>
          <option value="MIXED">Mixed</option>
          <option value="NEUTRAL">Neutral</option>
        </select>
        <select
          value={reviewStatus}
          onChange={(e) => setReviewStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Review Statuses</option>
          <option value="PENDING">Pending Human Review</option>
          <option value="APPROVED_AS_IS">Human Approved</option>
          <option value="REVISED_WITH_CORRECTIONS">Human Corrected</option>
          <option value="REJECTED_OVERREACH">Human Rejected</option>
        </select>
        <select
          value={eligibility}
          onChange={(e) => setEligibility(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Eligibility</option>
          <option value="ELIGIBLE">Eligible Active Only</option>
          <option value="EXCLUDED">Excluded Only</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "newest" | "oldest")}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
        </select>
      </div>

      {error && (
        <ModuleErrorBanner
          title="Unable to load Evidence Explorer records"
          message={error}
          onRetry={() => void fetchRecords(page)}
        />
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
          <div className="p-4 space-y-4">
            <ModuleProgressBanner
              title="Loading Evidence Explorer"
              stageMessage="Retrieving evidence from the database"
              detailText="Fetching paginated SourceRecords, EvidenceSpans, and classification tags."
            />
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 bg-slate-100 rounded" />
              ))}
            </div>
          </div>
        ) : records.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              No records matched these filters
            </div>
            <button
              type="button"
              onClick={() => applySavedView("all")}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Reset to All Evidence
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Service / Tag</th>
                  <th className="px-4 py-3">Excerpt</th>
                  <th className="px-4 py-3">Review Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => {
                  const occ = rec.occurrences?.[0];
                  const sourceName = occ?.source?.sourceKey ?? "UNKNOWN";
                  const pubDate = occ?.publishedAt
                    ? String(occ.publishedAt).slice(0, 10)
                    : String(rec.createdAt).slice(0, 10);
                  const cls = rec.classifications?.[0];
                  const firstTag = Array.isArray(cls?.aspectTagsJson)
                    ? cls.aspectTagsJson[0]
                    : null;

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {sourceName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {pubDate}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {firstTag?.serviceCategory
                          ? firstTag.serviceCategory.replace(/_/g, " ")
                          : "Unclassified"}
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

      {/* Inspection Drawer */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSelectedRecord(null)}
          />
          <div className="relative w-full max-w-xl bg-white h-full shadow-2xl overflow-y-auto p-6 z-10 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs font-semibold text-indigo-600">
                  {selectedRecord.provenanceTier} • {selectedRecord.domainScope}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Evidence Record Inspection
                </h2>
                <div className="text-xs text-slate-500 mt-0.5">
                  ID: {selectedRecord.id}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close detail drawer"
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1.5">
                Full Sanitized Content
              </div>
              <p className="text-sm text-slate-800 whitespace-pre-wrap bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                {selectedRecord.sanitizedContent}
              </p>
            </div>

            {selectedRecord.classifications?.[0] && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3.5 text-xs space-y-1.5">
                <div className="font-semibold text-indigo-950">
                  AI Classification ({selectedRecord.classifications[0].modelIdentifier})
                </div>
                <div>
                  <strong>Review Status:</strong>{" "}
                  {selectedRecord.classifications[0].reviewStatus}
                </div>
                <div>
                  <strong>Repeat Behavior:</strong>{" "}
                  {selectedRecord.classifications[0].reportedRepeatBehavior}
                </div>
                <div>
                  <strong>Tags:</strong>{" "}
                  {JSON.stringify(selectedRecord.classifications[0].aspectTagsJson)}
                </div>
              </div>
            )}

            {selectedRecord.evidenceSpans?.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  EvidenceSpans ({selectedRecord.evidenceSpans.length})
                </div>
                <div className="space-y-2">
                  {selectedRecord.evidenceSpans.map((span: any) => (
                    <div
                      key={span.id}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800"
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
                Occurrences &amp; Collection Runs ({selectedRecord.occurrences?.length ?? 0})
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
                    <div className="text-slate-500">
                      Published:{" "}
                      {occ.publishedAt
                        ? String(occ.publishedAt).slice(0, 10)
                        : "Unknown"}{" "}
                      • Run: {occ.collectionRunId ?? "Manual/Direct"}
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

            {!readOnlyMode && !selectedRecord.classifications?.length && (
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
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Run AI Classification
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
