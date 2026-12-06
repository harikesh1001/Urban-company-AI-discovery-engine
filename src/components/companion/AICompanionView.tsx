"use client";

import React, { useState } from "react";
import { Send, Sparkles, BookOpen, ShieldAlert } from "lucide-react";

interface AICompanionViewProps {
  interactions: any[];
  serviceRecords: any[];
  onAskQuestion: (question: string) => Promise<any>;
}

const SUGGESTED_PROMPTS = [
  "When was my AC last serviced?",
  "What did the technician mention during the last visit?",
  "Which appliances have upcoming maintenance reminders?",
  "What warranty information have I saved?",
  "Show me my unresolved service issues.",
];

export function AICompanionView({
  interactions,
  serviceRecords,
  onAskQuestion,
}: AICompanionViewProps) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localHistory, setLocalHistory] = useState<
    Array<{
      id: string;
      question: string;
      answer: string;
      source: string;
      citations?: Array<{ title: string; serviceDate?: string }>;
    }>
  >([]);

  async function submitPrompt(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setError(null);
    try {
      const res = await onAskQuestion(trimmed);
      const answerText =
        res?.answerText ?? res?.answer ?? res?.interaction?.answerText;
      const rawCitations =
        res?.sourcedCitations ??
        res?.savedFacts ??
        res?.citations ??
        res?.interaction?.sourcedCitationsJson ??
        [];
      const citations = Array.isArray(rawCitations)
        ? rawCitations.map((c: any) =>
            typeof c === "string"
              ? { title: c }
              : {
                  title: c.title ?? c.label ?? String(c),
                  serviceDate: c.serviceDate,
                  contentOrigin: c.isDemo
                    ? "DEMO_DATA"
                    : c.contentOrigin ?? undefined,
                }
          )
        : [];
      if (answerText) {
        setLocalHistory((prev) => [
          ...prev,
          {
            id: `msg-${Date.now()}`,
            question: trimmed,
            answer: answerText,
            source:
              res?.generationSource ??
              res?.interaction?.generationSource ??
              "DETERMINISTIC_RETRIEVAL",
            citations,
          },
        ]);
        setQuestion("");
      } else {
        setError("Could not retrieve a response. Please try again.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI Companion request failed.");
    } finally {
      setAsking(false);
    }
  }

  const combinedHistory =
    localHistory.length > 0
      ? localHistory
      : [...interactions]
          .slice(0, 6)
          .reverse()
          .map((i) => ({
            id: i.id,
            question: i.question ?? i.questionText ?? "",
            answer: i.answerText,
            source: i.generationSource ?? "SAVED_RETRIEVAL",
            citations: Array.isArray(i.sourcedCitationsJson)
              ? i.sourcedCitationsJson.map((c: any) =>
                  typeof c === "string" ? { title: c } : { title: c.title ?? String(c), serviceDate: c.serviceDate }
                )
              : undefined,
          }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Conversation Column */}
      <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                AI Home Care Companion
              </h1>
              <p className="text-[11px] text-slate-500">
                Grounded in your {serviceRecords.length} saved Service Memory record(s). Distinguishes saved facts from suggestions.
              </p>
            </div>
          </div>
        </div>

        {/* Message History */}
        <div className="p-5 space-y-4 min-h-[340px] max-h-[520px] overflow-y-auto bg-slate-50/50">
          {/* Welcome Message */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs text-slate-700 space-y-1.5 max-w-2xl">
            <div className="font-semibold text-slate-900">
              Hello! I check your saved Service Memory before answering.
            </div>
            <p>
              Ask about past service dates, technician notes, saved warranties, upcoming reminders, or open recovery issues. If a detail isn&apos;t saved yet, I&apos;ll tell you directly instead of guessing.
            </p>
          </div>

          {combinedHistory.map((item) => (
            <div key={item.id} className="space-y-2.5">
              {/* User bubble */}
              <div className="flex justify-end">
                <div className="bg-neutral-950 text-white text-xs px-4 py-2.5 rounded-2xl rounded-br-xs max-w-lg">
                  {item.question}
                </div>
              </div>

              {/* AI bubble */}
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 text-slate-800 text-xs px-4 py-3 rounded-2xl rounded-bl-xs max-w-2xl space-y-2 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-100">
                      {item.source === "GEMINI_MODEL"
                        ? "AI_SYNTHESIS_FROM_SAVED_RECORDS"
                        : "DETERMINISTIC_SERVICE_MEMORY_RETRIEVAL"}
                    </span>
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{item.answer}</p>
                  {item.citations && item.citations.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {item.citations.map((c: { title: string; serviceDate?: string; contentOrigin?: string }, idx: number) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium"
                        >
                          <BookOpen className="w-3 h-3" />
                          {c.title}
                          {c.serviceDate ? ` (${String(c.serviceDate).slice(0, 10)})` : ""}
                          {c.contentOrigin ? ` • ${c.contentOrigin}` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {asking && (
            <div className="text-xs text-slate-500 italic">
              Retrieving saved Service Memory records...
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPrompt(question);
          }}
          className="p-4 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about your AC service, warranties, or open issues..."
            className="flex-1 px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Ask
          </button>
        </form>
      </section>

      {/* Suggested Prompts & Grounding Rules */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Suggested Questions</h2>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                disabled={asking}
                onClick={() => void submitPrompt(p)}
                className="w-full text-left px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-xs font-medium text-slate-800 transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-600 space-y-1.5 shadow-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            Safety &amp; Retrieval Guardrails
          </div>
          <p className="text-[11px] leading-relaxed">
            Answers use deterministic Service Memory retrieval (or configured server-side AI when available). Urgent electrical, gas-leak, or burning-smell symptoms trigger immediate safety escalation guidance.
          </p>
        </div>
      </aside>
    </div>
  );
}
