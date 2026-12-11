"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Sparkles,
  BookOpen,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import type { WalkthroughActionEvent } from "./GuidedWalkthrough";

interface AICompanionViewProps {
  interactions: any[];
  serviceRecords: any[];
  onAskQuestion: (question: string) => Promise<any>;
  activeTourTarget?: string | null;
  demoPromptRequest?: { text: string; seq: number } | null;
  onTourAction?: (event: WalkthroughActionEvent) => void;
}

const SUGGESTED_PROMPTS = [
  "When was my AC last serviced?",
  "What did the technician mention during the last visit?",
  "Which appliances have upcoming maintenance reminders?",
  "What warranty information have I saved?",
  "Show me my unresolved service issues.",
];

type CitationItem = {
  title: string;
  serviceDate?: string;
  contentOrigin?: string;
};

export function AICompanionView({
  interactions,
  serviceRecords,
  onAskQuestion,
  activeTourTarget,
  demoPromptRequest,
  onTourAction,
}: AICompanionViewProps) {
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGuardrails, setShowGuardrails] = useState(false);
  const [expandedCitations, setExpandedCitations] = useState<
    Record<string, boolean>
  >({});
  const [localHistory, setLocalHistory] = useState<
    Array<{
      id: string;
      question: string;
      answer: string;
      source: string;
      insufficientInfo?: boolean;
      answerClassification?: string;
      citations?: CitationItem[];
    }>
  >([]);

  const threadRef = useRef<HTMLDivElement | null>(null);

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
            insufficientInfo: Boolean(i.insufficientInfo),
            answerClassification: i.answerClassification ?? undefined,
            citations: Array.isArray(i.sourcedCitationsJson)
              ? i.sourcedCitationsJson.map((c: any) =>
                  typeof c === "string"
                    ? { title: c }
                    : {
                        title: c.title ?? String(c),
                        serviceDate: c.serviceDate,
                        contentOrigin: c.isDemo
                          ? "DEMO_DATA"
                          : c.contentOrigin ?? undefined,
                      }
                )
              : undefined,
          }));

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [combinedHistory.length, asking]);

  useEffect(() => {
    if (demoPromptRequest?.text && demoPromptRequest.seq > 0) {
      void submitPrompt(demoPromptRequest.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoPromptRequest?.seq]);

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
      const citations: CitationItem[] = Array.isArray(rawCitations)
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
            insufficientInfo: Boolean(
              res?.insufficientInfo ??
                res?.interaction?.insufficientInfo ??
                res?.answerClassification === "INSUFFICIENT_INFO"
            ),
            answerClassification:
              res?.answerClassification ??
              res?.interaction?.answerClassification ??
              undefined,
            citations,
          },
        ]);
        setQuestion("");
      } else {
        setError("Could not retrieve a response. Please try again.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "AI Companion request failed."
      );
    } finally {
      setAsking(false);
    }
  }

  return (
    <div
      data-tour="ai-chat-area"
      className={`flex-1 min-h-0 flex flex-col bg-slate-50 ${
        activeTourTarget === "ai-chat-area"
          ? "ring-2 ring-inset ring-purple-600"
          : ""
      }`}
    >
      {/* Compact Chat Header */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs font-bold text-slate-900 truncate">
              AI Home Care Companion
            </h1>
            <p className="text-[10px] text-slate-500 truncate">
              Grounded in {serviceRecords.length} saved{" "}
              {serviceRecords.length === 1 ? "record" : "records"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowGuardrails((v) => !v)}
          aria-expanded={showGuardrails}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold text-slate-700 shrink-0"
        >
          <ShieldAlert className="w-3 h-3 text-amber-600" />
          Guardrails
        </button>
      </div>

      {showGuardrails && (
        <div className="shrink-0 px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-950 leading-relaxed">
          Answers use deterministic Service Memory retrieval (or configured server-side AI when available). Urgent electrical, gas-leak, or burning-smell symptoms trigger immediate safety escalation guidance.
        </div>
      )}

      {/* Scrollable Message Thread */}
      <div
        ref={threadRef}
        data-tour-target="ai-chat-thread"
        className={`flex-1 min-h-0 overflow-y-auto px-4 py-3.5 space-y-3 ${
          activeTourTarget === "ai-chat-thread"
            ? "ring-2 ring-inset ring-purple-600"
            : ""
        }`}
      >
        {/* Welcome Message */}
        <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-xs p-3.5 text-xs text-slate-700 space-y-1 max-w-[90%] shadow-2xs">
          <div className="font-bold text-slate-900">
            Hello! I check your saved Service Memory before answering.
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600">
            Ask about past service dates, technician notes, saved warranties, reminders, or open issues. If a detail isn&apos;t saved yet, I&apos;ll say so instead of guessing.
          </p>
        </div>

        {combinedHistory.map((item) => {
          const isExpanded = Boolean(expandedCitations[item.id]);
          const firstCitation = item.citations?.[0];
          return (
            <div key={item.id} className="space-y-2.5">
              {/* User bubble */}
              <div className="flex justify-end">
                <div className="bg-neutral-950 text-white text-xs px-3.5 py-2.5 rounded-2xl rounded-br-xs max-w-[85%] leading-relaxed shadow-2xs">
                  {item.question}
                </div>
              </div>

              {/* AI bubble */}
              <div className="flex justify-start">
                <div
                  onClick={() => onTourAction?.("review_ai_answer")}
                  className="bg-white border border-slate-200 text-slate-800 text-xs px-3.5 py-3 rounded-2xl rounded-bl-xs max-w-[92%] space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        item.insufficientInfo ||
                        item.answerClassification === "INSUFFICIENT_INFO"
                          ? "bg-amber-50 text-amber-900 border-amber-200"
                          : item.answerClassification === "SAFETY_ESCALATION"
                            ? "bg-red-50 text-red-900 border-red-200"
                            : "bg-purple-50 text-purple-800 border-purple-100"
                      }`}
                    >
                      {item.insufficientInfo ||
                      item.answerClassification === "INSUFFICIENT_INFO"
                        ? "Information not saved"
                        : item.answerClassification === "SAFETY_ESCALATION"
                          ? "Safety guidance"
                          : "From your service history"}
                    </span>
                  </div>

                  <p className="leading-relaxed whitespace-pre-wrap">
                    {item.answer}
                  </p>

                  {/* Compact Expandable Service-Memory Citations Card */}
                  {item.citations && item.citations.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedCitations((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }));
                          onTourAction?.("expand_ai_citation");
                        }}
                        aria-expanded={isExpanded}
                        className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100 transition-colors"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <BookOpen className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                          <span className="text-[10px] font-semibold text-slate-800 truncate">
                            {firstCitation?.title}
                            {firstCitation?.serviceDate
                              ? ` (${String(firstCitation.serviceDate).slice(0, 10)})`
                              : ""}
                            {item.citations.length > 1
                              ? ` +${item.citations.length - 1} more`
                              : ""}
                          </span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-200/80 space-y-1.5">
                          {item.citations.map((c: CitationItem, idx: number) => (
                            <div
                              key={idx}
                              className="p-2 rounded-lg bg-white border border-slate-200 text-[10px] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate">
                                  {c.title}
                                </div>
                                {c.serviceDate && (
                                  <div className="text-slate-500">
                                    Service date: {String(c.serviceDate).slice(0, 10)}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {asking && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white border border-slate-200 text-[11px] text-slate-500 italic">
            Retrieving saved Service Memory records...
          </div>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}
      </div>

      {/* Horizontally Scrollable Suggested Question Chips */}
      <div
        data-tour-target="ai-suggested-chips"
        className={`shrink-0 bg-white/90 border-t border-slate-200/70 px-3 py-2 flex gap-2 overflow-x-auto no-scrollbar ${
          activeTourTarget === "ai-suggested-chips"
            ? "ring-2 ring-inset ring-purple-600 bg-purple-50/50"
            : ""
        }`}
      >
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={asking}
            onClick={() => {
              void submitPrompt(p).then(() => {
                onTourAction?.("select_ai_chip_and_ask");
              });
            }}
            className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200 text-[11px] font-medium text-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Persistent Bottom Message Composer */}
      <form
        data-tour-target="ai-composer"
        onSubmit={(e) => {
          e.preventDefault();
          void submitPrompt(question).then(() => {
            onTourAction?.("submit_ai_question");
          });
        }}
        className={`shrink-0 px-3 py-2.5 bg-white border-t border-slate-200 flex items-center gap-2 ${
          activeTourTarget === "ai-composer"
            ? "ring-2 ring-inset ring-purple-600"
            : ""
        }`}
      >
        <input
          type="text"
          value={question}
          onChange={(e) => {
            const val = e.target.value;
            setQuestion(val);
            if (val.trim().length >= 5) {
              onTourAction?.("type_ai_question");
            }
          }}
          onFocus={() => {
            setTimeout(() => {
              if (threadRef.current) {
                threadRef.current.scrollTop = threadRef.current.scrollHeight;
              }
            }, 150);
          }}
          placeholder="Ask about AC, warranties, or issues..."
          className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white"
        />
        <button
          type="submit"
          disabled={asking || !question.trim()}
          aria-label="Send message"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-40 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
