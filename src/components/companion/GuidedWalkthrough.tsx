"use client";

import React from "react";
import {
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  Play,
} from "lucide-react";

export const TOTAL_WALKTHROUGH_STEPS = 7;

interface GuidedWalkthroughProps {
  open: boolean;
  step: number; // 1..7
  isDemoHousehold: boolean;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onFinish: () => void;
  onTryExampleQuestion: () => void;
}

export function GuidedWalkthrough({
  open,
  step,
  isDemoHousehold,
  onNext,
  onBack,
  onSkip,
  onFinish,
  onTryExampleQuestion,
}: GuidedWalkthroughProps) {
  if (!open) return null;

  const isCenteredCard = step === 1 || step === 7;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`Guided Walkthrough Step ${step} of ${TOTAL_WALKTHROUGH_STEPS}`}
      className={
        isCenteredCard
          ? "absolute inset-0 z-40 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          : "absolute inset-x-3 bottom-[74px] z-40 pointer-events-auto"
      }
    >
      <div className="w-full max-h-[82dvh] overflow-y-auto bg-white rounded-3xl border border-purple-200 shadow-2xl p-4 space-y-3">
        {/* Top Progress & Skip Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-[11px] font-bold text-purple-800">
              Step {step} of {TOTAL_WALKTHROUGH_STEPS}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-lg"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Close walkthrough"
              className="p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: TOTAL_WALKTHROUGH_STEPS }).map((_, idx) => (
            <div
              key={idx}
              className={`h-1 rounded-full transition-colors ${
                idx + 1 <= step ? "bg-purple-600" : "bg-slate-200"
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        {step === 1 && (
          <div className="space-y-2.5 text-xs">
            <h2 className="text-base font-bold text-slate-900">
              Welcome to Home Care Companion
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Urban Company is proposing this post-service Companion to help customers manage their home after a visit—keeping service history, care reminders, issue tracking, and grounded AI Q&amp;A in one calm place.
            </p>
            {isDemoHousehold && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
                This prototype uses sample household and service information to demonstrate the proposed experience. Your actual Urban Company account, bookings, and support integrations are not connected.
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Home Overview
            </h2>
            <p className="text-slate-600 leading-relaxed">
              This is your home overview. It helps you understand what needs attention, what services you have used, and what actions you may want to take next.
            </p>
            <div className="text-[11px] text-slate-500">
              Includes quick actions, open issue alerts, upcoming care, and recent services.
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              My Home (3 Unified Sections)
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Your service history, maintenance activities, and service-related issues are organized in one place, so you don&apos;t need to search through old conversations or remember every service detail.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] font-semibold text-purple-800">
              <span className="px-2 py-0.5 rounded-full bg-purple-50 border border-purple-200">
                My Services
              </span>
              <span className="px-2 py-0.5 rounded-full bg-purple-50 border border-purple-200">
                Care &amp; Maintenance
              </span>
              <span className="px-2 py-0.5 rounded-full bg-purple-50 border border-purple-200">
                Issue Resolution
              </span>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Service Memory
            </h2>
            <p className="text-slate-600 leading-relaxed">
              The Companion can use information saved in your service history to answer relevant questions. It only knows the details that are available in your saved records.
            </p>
            <div className="text-[11px] text-slate-500">
              Captures service date, category, brand/provider, notes, and warranty details when recorded.
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-2 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              AI Companion &amp; Grounded Citations
            </h2>
            <p className="text-slate-600 leading-relaxed">
              When you ask a question, the assistant interprets it, matches relevant service details, retrieves the saved record, answers, and cites its source—or says when info is unavailable.
            </p>
            <button
              type="button"
              onClick={onTryExampleQuestion}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-[11px] font-semibold hover:bg-purple-100"
            >
              <Play className="w-3 h-3 fill-current" />
              Try: &ldquo;When was my AC last serviced?&rdquo;
            </button>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-1.5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">
              Issue Resolution Tracker
            </h2>
            <p className="text-slate-600 leading-relaxed">
              If something goes wrong after a service, you can record the issue and follow its progress here. This prototype demonstrates the tracking experience; it does not connect to Urban Company&apos;s live support or dispatch systems.
            </p>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0" />
              <h2 className="text-base font-bold text-slate-900">
                AI Transparency &amp; Guardrails
              </h2>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="font-bold text-emerald-950 text-[11px]">
                What AI is used for
              </div>
              <ul className="space-y-1 text-[11px] text-emerald-900">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Understanding natural-language questions</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Retrieving relevant service memories &amp; summarizing records</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Identifying missing information &amp; contextual care guidance</span>
                </li>
              </ul>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 text-[11px]">
                What AI does not do
              </div>
              <ul className="space-y-1 text-[11px] text-slate-700 list-disc pl-4">
                <li>Invent missing service records or guarantee warranty eligibility</li>
                <li>Automatically dispatch professionals or make bookings/payments</li>
                <li>Claim an issue is resolved without an actual recorded update</li>
              </ul>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onBack}
            disabled={step === 1}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 disabled:opacity-40 min-h-[38px]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </button>

          {step < TOTAL_WALKTHROUGH_STEPS ? (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 min-h-[38px]"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-semibold hover:bg-purple-800 min-h-[38px]"
            >
              Finish Tour
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
