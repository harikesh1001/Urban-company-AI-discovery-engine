"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";

const SUGGESTED_QUESTIONS = [
  "What are the most common complaints about cleaning services?",
  "What issues are repeatedly mentioned after a service is completed?",
  "What has changed over the last six months?",
  "Which service categories have the strongest negative signals?",
  "What are the most frequent app-related complaints?",
  "Which customer problems have contradictory evidence?",
  "What opportunities have the strongest supporting evidence?",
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
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-3 animate-pulse">
          <div className="h-4 w-1/3 bg-slate-200 rounded" />
          <div className="h-16 bg-slate-100 rounded" />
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
            {answer.answerText ?? answer.summary}
          </p>

          {(answer.citedSpans ?? answer.evidenceReferences ?? []).length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="text-xs font-semibold uppercase text-slate-500">
                Cited Empirical Evidence
              </div>
              <div className="space-y-2">
                {(answer.citedSpans ?? answer.evidenceReferences ?? []).map(
                  (ref: any, idx: number) => (
                    <div
                      key={ref.id ?? idx}
                      className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                    >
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
        </div>
      )}
    </div>
  );
}
