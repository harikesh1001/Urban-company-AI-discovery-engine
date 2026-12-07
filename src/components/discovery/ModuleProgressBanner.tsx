"use client";

import React from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";

interface ModuleProgressBannerProps {
  title: string;
  stageMessage: string;
  progressPct?: number | null;
  detailText?: string;
}

export function ModuleProgressBanner({
  title,
  stageMessage,
  progressPct = null,
  detailText,
}: ModuleProgressBannerProps) {
  const isDeterminate =
    typeof progressPct === "number" && Number.isFinite(progressPct);
  const clampedPct = isDeterminate
    ? Math.max(0, Math.min(100, Math.round(progressPct)))
    : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white border border-indigo-200 rounded-xl p-4 shadow-xs space-y-2.5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Loader2 className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">
              {title}
            </div>
            <div className="text-xs text-slate-600 truncate">
              {stageMessage}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right">
          {clampedPct !== null ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 tabular-nums">
              {clampedPct}%
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              In progress
            </span>
          )}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clampedPct ?? undefined}
        aria-valuetext={clampedPct !== null ? `${clampedPct}%` : stageMessage}
        className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
      >
        {clampedPct !== null ? (
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(4, clampedPct)}%` }}
          />
        ) : (
          <div className="h-full w-2/5 bg-indigo-600/85 rounded-full animate-pulse" />
        )}
      </div>

      {detailText && (
        <div className="text-[11px] text-slate-500">{detailText}</div>
      )}
    </div>
  );
}

interface ModuleErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ModuleErrorBanner({
  title = "Unable to load module data",
  message,
  onRetry,
}: ModuleErrorBannerProps) {
  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-red-900">{title}</div>
          <div className="text-xs text-red-700">{message}</div>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-red-300 text-red-800 hover:bg-red-100 self-start sm:self-center shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
