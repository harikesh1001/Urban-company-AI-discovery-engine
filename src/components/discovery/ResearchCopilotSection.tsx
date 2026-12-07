"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import { ModuleProgressBanner, ModuleErrorBanner } from "./ModuleProgressBanner";

const SUGGESTED_QUESTIONS = [
  "What are the most frequent customer pain points?",
  "Which service-related problems appear most frequently?",
  "What evidence supports the Home Care & Recovery Companion?",
  "Why was the Companion prioritized over pricing transparency?",
  "What are the major customer journey problems?",
  "What limitations exist in the research?",
];

export function ResearchCopilotSection() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<any>(null);

  async function submitQuestion(qText: string) {
    const trimmed = qText.trim();
    if (trimmed.length < 5) {
      setError("Please enter at least 5 characters.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20_000);
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Copilot query failed");
        return;
      }
      setAnswer(data.answer ?? null);
    } catch (err) {
      setError(
        err instanceof Error && err.name === "AbortError"
          ? "Request timed out. Please try a narrower research question."
          : "Unable to query Research Copilot."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Research Copilot (Read-Only)
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Ask grounded questions over persisted empirical records and exact EvidenceSpans. Never mutates database state or fabricates unsupported findings.
        </p>
      </div>

      {/* Suggested questions */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
        <div>
          <div className="text-xs font-semibold uppercase text-slate-500 mb-2">
            Suggested Research Questions
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setQuestion(q);
                  void submitQuestion(q);
                }}
                className="text-left text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50 text-slate-700 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(question);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a grounded question about customer friction or repeat behavior..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {loading ? "Searching Evidence..." : "Ask Copilot"}
          </button>
        </form>

        {error && (
          <ModuleErrorBanner
            title="Research Copilot query issue"
            message={error}
            onRetry={() => {
              if (question.trim().length >= 5) void submitQuestion(question);
            }}
          />
        )}
      </div>

      {loading && (
        <div className="space-y-3">
          <ModuleProgressBanner
            title="Running Research Copilot Synthesis"
            stageMessage="Retrieving evidence from the database and synthesizing grounded citations"
            detailText="Matching verified empirical records and EvidenceSpans without fabricating unsupported claims."
          />
          <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-3 animate-pulse">
            <div className="h-4 w-1/3 bg-slate-200 rounded" />
            <div className="h-16 bg-slate-100 rounded" />
          </div>
        </div>
      )}

      {!loading && answer && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
              {answer.generationSource ?? "GROUNDED_COPILOT"}
            </span>
            {answer.insufficientEvidence && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-amber-50 text-amber-800">
                Insufficient Evidence Disclosure
              </span>
            )}
          </div>
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
            {answer.answerText ?? answer.interpretation ?? answer.summary}
          </p>

          {(answer.citedSpans ?? answer.directObservations ?? answer.evidenceReferences ?? []).length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="text-xs font-semibold uppercase text-slate-500">
                Cited Empirical Evidence
              </div>
              <div className="space-y-2">
                {(answer.citedSpans ?? answer.directObservations ?? answer.evidenceReferences ?? []).map(
                  (ref: any, idx: number) => (
                    <div
                      key={ref.id ?? ref.sourceRecordId ?? idx}
                      className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                    >
                      <span className="inline-block mr-2 px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-semibold">
                        {ref.stance ?? "OBSERVATION"}
                      </span>
                      &ldquo;{ref.exactText ?? ref.excerpt ?? ref.text}&rdquo;
                      {ref.sourceUrl && (
                        <a
                          href={ref.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 text-indigo-600 hover:underline"
                        >
                          Source ↗
                        </a>
                      )}
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {Array.isArray(answer.limitations) && answer.limitations.length > 0 && (
            <div className="pt-2 border-t border-slate-200 space-y-1">
              <div className="text-[11px] font-semibold uppercase text-slate-400">
                Scope &amp; Limitations
              </div>
              <ul className="list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                {answer.limitations.map((lim: string, i: number) => (
                  <li key={i}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
