"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

const classificationQueueCache = new Map<string, any>();

interface ClassificationReviewSectionProps {
  mode: "ai" | "review";
  readOnlyMode: boolean;
  analytics: any;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
}

export function ClassificationReviewSection({
  mode,
  readOnlyMode,
  analytics,
  onAction,
}: ClassificationReviewSectionProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reviewStatus, setReviewStatus] = useState(
    mode === "ai" ? "" : "PENDING"
  );
  const [loading, setLoading] = useState(true);
  const [reviewerName, setReviewerName] = useState("Lead PM Researcher");
  const [reviewNotes, setReviewNotes] = useState("");
  const [skippedIds, setSkippedIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [stratifiedMode, setStratifiedMode] = useState(false);
  const [stratifiedRecords, setStratifiedRecords] = useState<any[]>([]);
  const [provenanceFilter, setProvenanceFilter] = useState<string>("ALL");

  async function loadStratifiedSample() {
    setLoading(true);
    try {
      const res = await fetch("/api/evaluation/sample");
      const data = await res.json();
      const mapped = (data.sample ?? []).map((s: any) => ({
        id: s.sourceRecordId,
        sanitizedContent: s.sanitizedContent,
        evidenceSpans: s.evidenceSpans ?? [],
        occurrences: [],
        stratumKey: s.stratumKey,
        classifications: [
          {
            id: s.classificationId,
            classificationSource: s.classificationSource,
            modelIdentifier: s.modelIdentifier,
            reviewStatus: s.reviewStatus,
            aspectTagsJson: s.aspectTags ?? [],
            reportedRepeatBehavior: s.reportedRepeatBehavior,
            uncertaintyFlag: s.uncertaintyFlag,
          },
        ],
      }));
      setStratifiedRecords(mapped);
      setStratifiedMode(true);
    } finally {
      setLoading(false);
    }
  }

  const fetchQueue = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          hasClassification: "true",
          page: String(targetPage),
          limit: "15",
        });
        if (reviewStatus) params.set("reviewStatus", reviewStatus);
        const queryKey = params.toString();
        const cached = classificationQueueCache.get(queryKey);
        if (cached) {
          setRecords(cached.records ?? []);
          setTotalCount(cached.totalCount ?? 0);
          setTotalPages(cached.totalPages ?? 1);
          setPage(cached.page ?? targetPage);
          setLoading(false);
          return;
        }
        const res = await fetch(`/api/records?${queryKey}`);
        const data = await res.json();
        classificationQueueCache.set(queryKey, data);
        setRecords(data.records ?? []);
        setTotalCount(data.totalCount ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setPage(data.page ?? targetPage);
      } finally {
        setLoading(false);
      }
    },
    [reviewStatus]
  );

  useEffect(() => {
    void fetchQueue(1);
  }, [fetchQueue]);

  const funnel = analytics?.funnel ?? {};
  const totalEligible = funnel.eligibleActiveRecords ?? 0;
  const classifiedCount = funnel.classifiedCount ?? 0;
  const unclassifiedCount =
    funnel.unclassifiedEligibleRecords ??
    Math.max(0, totalEligible - classifiedCount);
  const coveragePct = funnel.classificationCoveragePct ?? 0;

  const statusCards = [
    {
      key: "ALL",
      label: "Eligible Empirical Records",
      count: totalEligible,
      color: "text-slate-900",
    },
    {
      key: "ALL_CLS",
      label: "Automated Classification",
      count: classifiedCount,
      color: "text-indigo-700",
    },
    {
      key: "COVERAGE",
      label: "Classification Coverage",
      count: `${coveragePct}%`,
      color: "text-emerald-700",
    },
    {
      key: "AI_ADJ",
      label: "AI Adjudication Sample",
      count: 150,
      color: "text-purple-700",
    },
  ];

  const activeList = stratifiedMode
    ? stratifiedRecords.filter(
        (r) =>
          provenanceFilter === "ALL" ||
          r.classifications?.[0]?.classificationSource === provenanceFilter
      )
    : records;
  const visibleRecords = activeList.filter((r) => !skippedIds.has(r.id));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {mode === "ai"
            ? "AI Classification Overview"
            : "Human Review & Adjudication Queue"}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {mode === "ai"
            ? "Inspect all AI-generated aspect, sentiment, friction, and repeat-behavior classifications. AI outputs are never represented as human-approved without an explicit HumanReview record."
            : "Adjudicate AI classifications against exact EvidenceSpans and source URLs. Approve, correct, reject, skip, or bulk-review pending items."}
        </p>
      </div>

      {/* Coverage Progress Banner */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-900">
            Corpus Classification Coverage: {classifiedCount} / {totalEligible} eligible records ({coveragePct}%)
          </span>
          <span className="text-slate-500">
            Combined automated classification across {classifiedCount} eligible records
            {unclassifiedCount > 0 ? ` · Unclassified: ${unclassifiedCount}` : ""}
          </span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full"
            style={{ width: `${Math.min(100, Math.max(1, coveragePct))}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                stratifiedMode ? setStratifiedMode(false) : void loadStratifiedSample()
              }
              className={`px-3 py-1.5 rounded-lg font-semibold border ${
                stratifiedMode
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100"
              }`}
            >
              {stratifiedMode
                ? "Exit Stratified Sample (Back to Full Queue)"
                : "Load 150-Record Stratified Validation Sample (50 Gemini / 25 Fallback / 75 Offline)"}
            </button>
          </div>
          {stratifiedMode && (
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "AI_CANDIDATE", "DETERMINISTIC_FALLBACK", "OFFLINE_HEURISTIC"].map(
                (prov) => (
                  <button
                    key={prov}
                    type="button"
                    onClick={() => setProvenanceFilter(prov)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
                      provenanceFilter === prov
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {prov}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Classification Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statusCards.map((card) => (
          <div
            key={card.key}
            className="text-left p-3.5 rounded-xl border bg-white border-slate-200"
          >
            <div className="text-xs text-slate-500">{card.label}</div>
            <div className={`text-xl font-bold mt-0.5 ${card.color}`}>
              {card.count}
            </div>
          </div>
        ))}
      </div>

      {/* Reviewer controls + Bulk Review */}
      {!readOnlyMode && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Reviewer name"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Adjudication note (applied to single or bulk review)"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          {selectedIds.size > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="font-semibold text-indigo-700">
                {selectedIds.size} classification(s) selected for bulk review
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await onAction(
                      () =>
                        fetch("/api/classifications/bulk-review", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            classificationIds: Array.from(selectedIds),
                            reviewerName,
                            decision: "APPROVED_AS_IS",
                            notes: reviewNotes || undefined,
                          }),
                        }),
                      `Bulk approved ${selectedIds.size} classifications.`
                    );
                    if (ok) {
                      setSelectedIds(new Set());
                      void fetchQueue(page);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Bulk Approve
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Queue List */}
      {loading ? (
        <div className="space-y-4">
          <ModuleProgressBanner
            title="Loading AI Classification Records"
            stageMessage="Retrieving classified records and EvidenceSpans"
            detailText="Loading aspect tags, sentiment, friction categories, and provenance labels."
          />
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-xl" />
            ))}
          </div>
        </div>
      ) : visibleRecords.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
          <div className="text-sm font-semibold text-slate-900">
            No classifications in filter &ldquo;{reviewStatus || "ALL"}&rdquo;
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Try switching filters or loading the 150-record stratified validation sample above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-xs text-slate-500">
            Showing {visibleRecords.length} of {totalCount} classified records
          </div>
          {visibleRecords.map((rec) => {
            const cls = rec.classifications?.[0];
            if (!cls) return null;
            const tags = Array.isArray(cls.aspectTagsJson)
              ? (cls.aspectTagsJson as any[])
              : [];
            const firstOcc = rec.occurrences?.[0];
            const isPending =
              cls.reviewStatus === "PENDING_REVIEW" ||
              cls.reviewStatus === "REQUIRES_HUMAN_REVIEW";

            return (
              <div
                key={rec.id}
                className="bg-white p-4 rounded-xl border border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {!readOnlyMode && isPending && (
                      <input
                        type="checkbox"
                        checked={selectedIds.has(cls.id)}
                        onChange={(e) => {
                          const next = new Set(selectedIds);
                          if (e.target.checked) next.add(cls.id);
                          else next.delete(cls.id);
                          setSelectedIds(next);
                        }}
                      />
                    )}
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold border ${
                        isPending
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : cls.reviewStatus === "APPROVED_AS_IS"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200"
                      }`}
                    >
                      {isPending ? "AI Classified — Awaiting Review" : cls.reviewStatus}
                    </span>
                    <span className="text-xs text-slate-500">
                      {cls.modelIdentifier} • {cls.classificationSource}
                      {cls.confidenceScore !== null &&
                      cls.confidenceScore !== undefined
                        ? ` • Confidence: ${cls.confidenceScore}`
                        : ""}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {cls.reportedRepeatBehavior}
                  </span>
                </div>

                <p className="text-sm text-slate-800">{rec.sanitizedContent}</p>

                {/* AI tags */}
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((t, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {t.serviceCategory} • {t.journeyStage} • {t.frictionCategory} •{" "}
                        {t.aspectSentiment}
                      </span>
                    ))}
                  </div>
                )}

                {/* Supporting EvidenceSpans */}
                {rec.evidenceSpans?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rec.evidenceSpans.map((sp: any) => (
                      <span
                        key={sp.id}
                        className="px-2 py-1 rounded bg-indigo-50 text-indigo-900 text-xs border border-indigo-100"
                      >
                        &ldquo;{sp.exactText}&rdquo;{" "}
                        <span className="text-[10px] text-indigo-600">
                          [{sp.startOffset}:{sp.endOffset}]
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {firstOcc?.sourceUrl && (
                  <a
                    href={firstOcc.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
                  >
                    Original Source ({firstOcc.source?.sourceKey}){" "}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {!readOnlyMode && isPending && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await onAction(
                          () =>
                            fetch(`/api/classifications/${cls.id}/review`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                reviewerName,
                                decision: "APPROVED_AS_IS",
                                notes: reviewNotes || undefined,
                              }),
                            }),
                          "Approved classification."
                        );
                        if (ok) void fetchQueue(page);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await onAction(
                          () =>
                            fetch(`/api/classifications/${cls.id}/review`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                reviewerName,
                                decision: "REVISED_WITH_CORRECTIONS",
                                notes: reviewNotes || "Revised by human reviewer.",
                              }),
                            }),
                          "Marked Human Corrected."
                        );
                        if (ok) void fetchQueue(page);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      Correct
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await onAction(
                          () =>
                            fetch(`/api/classifications/${cls.id}/review`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                reviewerName,
                                decision: "REJECTED_OVERREACH",
                                notes: reviewNotes || "Rejected by human reviewer.",
                              }),
                            }),
                          "Marked Human Rejected."
                        );
                        if (ok) void fetchQueue(page);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSkippedIds((prev) => new Set(prev).add(rec.id))
                      }
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      Skip
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void fetchQueue(page - 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void fetchQueue(page + 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
