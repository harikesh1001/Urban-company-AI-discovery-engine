"use client";

import React, { useCallback, useEffect, useState } from "react";

interface ClassificationReviewSectionProps {
  readOnlyMode: boolean;
  analytics: any;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
}

export function ClassificationReviewSection({
  readOnlyMode,
  analytics,
  onAction,
}: ClassificationReviewSectionProps) {
  const [records, setRecords] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reviewStatus, setReviewStatus] = useState("UNREVIEWED");
  const [loading, setLoading] = useState(true);
  const [reviewerName, setReviewerName] = useState("Lead PM Researcher");
  const [reviewNotes, setReviewNotes] = useState("");

  const fetchQueue = useCallback(async (targetPage: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        hasClassification: "true",
        page: String(targetPage),
        limit: "15",
      });
      if (reviewStatus) params.set("reviewStatus", reviewStatus);
      const res = await fetch(`/api/records?${params.toString()}`);
      const data = await res.json();
      setRecords(data.records ?? []);
      setTotalCount(data.totalCount ?? 0);
      setTotalPages(data.totalPages ?? 1);
      setPage(data.page ?? targetPage);
    } finally {
      setLoading(false);
    }
  }, [reviewStatus]);

  useEffect(() => {
    void fetchQueue(1);
  }, [fetchQueue]);

  const statusCounts = analytics?.distributions?.reviewStatus ?? {};

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Classification &amp; Human Review
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect AI classifications with their supporting EvidenceSpans. Unreviewed AI outputs are never marked human-verified.
        </p>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["UNREVIEWED", "Pending Review", "text-amber-700"],
          ["HUMAN_APPROVED", "Human Approved", "text-emerald-700"],
          ["HUMAN_CORRECTED", "Human Corrected", "text-indigo-700"],
          ["HUMAN_REJECTED", "Human Rejected", "text-red-700"],
        ].map(([key, label, color]) => (
          <button
            key={key}
            type="button"
            onClick={() => setReviewStatus(key)}
            className={`text-left p-3.5 rounded-xl border transition-colors ${
              reviewStatus === key
                ? "bg-indigo-50 border-indigo-300"
                : "bg-white border-slate-200 hover:bg-slate-50"
            }`}
          >
            <div className="text-xs text-slate-500">{label}</div>
            <div className={`text-xl font-bold mt-0.5 ${color}`}>
              {statusCounts[key] ?? 0}
            </div>
          </button>
        ))}
      </div>

      {!readOnlyMode && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            placeholder="Optional adjudication / correction note"
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      )}

      {/* Queue list */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-xl" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
          <div className="text-sm font-semibold text-slate-900">
            No classified records in &ldquo;{reviewStatus || "ALL"}&rdquo;
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {reviewStatus === "UNREVIEWED"
              ? "All classified records have been reviewed, or no AI classifications are pending."
              : `No records currently have status ${reviewStatus}. Select Pending Review above to inspect unreviewed AI classifications.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-xs text-slate-500">
            Showing {records.length} of {totalCount} records ({reviewStatus || "All"})
          </div>
          {records.map((rec) => {
            const cls = rec.classifications?.[0];
            if (!cls) return null;
            return (
              <div
                key={rec.id}
                className="bg-white p-4 rounded-xl border border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      {cls.reviewStatus}
                    </span>
                    <span className="text-xs text-slate-500">
                      {cls.classificationSource} • {cls.modelUsed}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {cls.reportedRepeatBehavior}
                  </span>
                </div>

                <p className="text-sm text-slate-800">{rec.sanitizedContent}</p>

                {rec.evidenceSpans?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rec.evidenceSpans.slice(0, 3).map((sp: any) => (
                      <span
                        key={sp.id}
                        className="px-2 py-1 rounded bg-indigo-50 text-indigo-900 text-xs border border-indigo-100"
                      >
                        &ldquo;{sp.exactText}&rdquo;
                      </span>
                    ))}
                  </div>
                )}

                {cls.reasoningSummary && (
                  <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg">
                    <strong>AI Rationale:</strong> {cls.reasoningSummary}
                  </div>
                )}

                {!readOnlyMode && cls.reviewStatus === "UNREVIEWED" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(["HUMAN_APPROVED", "HUMAN_CORRECTED", "HUMAN_REJECTED"] as const).map(
                      (decision) => (
                        <button
                          key={decision}
                          type="button"
                          onClick={async () => {
                            const ok = await onAction(
                              () =>
                                fetch(`/api/classifications/${cls.id}/review`, {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    reviewerName,
                                    reviewStatus: decision,
                                    notes: reviewNotes || undefined,
                                  }),
                                }),
                              `Marked ${decision}.`
                            );
                            if (ok) void fetchQueue(page);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            decision === "HUMAN_APPROVED"
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : decision === "HUMAN_CORRECTED"
                                ? "bg-indigo-600 text-white hover:bg-indigo-700"
                                : "bg-red-600 text-white hover:bg-red-700"
                          }`}
                        >
                          {decision.replace("HUMAN_", "")}
                        </button>
                      )
                    )}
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
