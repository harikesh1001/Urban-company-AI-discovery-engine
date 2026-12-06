"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Home,
  Wrench,
  ShieldCheck,
  Sparkles,
  User,
  RotateCcw,
  LogOut,
  X,
  ArrowLeft,
} from "lucide-react";
import type { CompanionDestination } from "./types";

interface CompanionShellProps {
  activeDestination: CompanionDestination;
  onNavigate: (dest: CompanionDestination) => void;
  authenticated: boolean;
  profile: any;
  openIssuesCount: number;
  onResetDemo: () => Promise<void>;
  onSignOut: () => Promise<void>;
  statusMessage: string | null;
  errorMessage: string | null;
  onClearMessages: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: CompanionDestination;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "home", label: "Home", icon: Home },
  { id: "my_services", label: "My Services", icon: Wrench },
  { id: "care_recovery", label: "Care & Recovery", icon: ShieldCheck },
  { id: "ai_companion", label: "AI Companion", icon: Sparkles },
];

export function CompanionShell({
  activeDestination,
  onNavigate,
  authenticated,
  profile,
  openIssuesCount,
  onResetDemo,
  onSignOut,
  statusMessage,
  errorMessage,
  onClearMessages,
  children,
}: CompanionShellProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col pb-20 md:pb-8">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              title="Back to Research Workspace"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 pr-2 border-r border-slate-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Research
            </Link>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-neutral-950 text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                UC
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-slate-900 truncate">
                  Home Care Companion
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {profile?.city || "Urban Company Consumer Prototype"}
                </div>
              </div>
            </div>
          </div>

          {/* Desktop 4-tab navigation (lg+ so 768px tablet stays uncluttered) */}
          {authenticated && (
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeDestination === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.id === "care_recovery" && openIssuesCount > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        {openIssuesCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Household selector & profile access */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {profile?.isDemo && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                DEMO_DATA
              </span>
            )}
            {authenticated && (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
              >
                <User className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                <span className="max-w-[90px] sm:max-w-[130px] truncate">
                  {profile?.displayName || "Household"}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-5">
        {(statusMessage || errorMessage) && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              errorMessage
                ? "bg-red-50 border-red-200 text-red-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}
          >
            <span>{errorMessage || statusMessage}</span>
            <button
              type="button"
              onClick={onClearMessages}
              aria-label="Dismiss notification"
              className="text-current opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {children}
      </main>

      {/* Truthful Storage & Prototype Footer */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-4 text-[11px] text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span>
          Consumer MVP Prototype — Household records are persisted in PostgreSQL (Supabase) and scoped by HTTP-only session cookie. Not connected to live Urban Company dispatch, payments, or CRM.
        </span>
        <Link href="/" className="text-purple-700 font-medium hover:underline shrink-0">
          Open Research Workspace →
        </Link>
      </footer>

      {/* Mobile & Tablet Bottom Navigation */}
      {authenticated && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-4 h-16 px-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeDestination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                  active ? "text-purple-700" : "text-slate-500"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.id === "care_recovery" ? (
                  <>
                    <span className="sm:hidden">Care</span>
                    <span className="hidden sm:inline">Care &amp; Recovery</span>
                  </>
                ) : (
                  <span className="truncate max-w-full px-1">{item.label}</span>
                )}
                {item.id === "care_recovery" && openIssuesCount > 0 && (
                  <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-amber-500" />
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Household Profile & Settings Modal */}
      {profileOpen && authenticated && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Household Profile and Settings"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Household Profile &amp; Settings
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile dialog"
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">
                  {profile?.displayName}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-800">
                  {profile?.isDemo ? "DEMO_DATA" : "CUSTOMER_PROFILE"}
                </span>
              </div>
              <div className="text-slate-600">
                {profile?.city} • {profile?.homeSize || "Home size not set"} •{" "}
                {profile?.householdType || "Household"}
              </div>
              <div className="text-[11px] text-slate-500 pt-1">
                Data stored in PostgreSQL (Supabase) isolated to your household cookie. Demo households never mix with empirical research records.
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={async () => {
                  setProfileOpen(false);
                  await onResetDemo();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {profile?.isDemo
                  ? "Reset Demonstration Household"
                  : "Switch to Demonstration Household (DEMO_DATA)"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setProfileOpen(false);
                  await onSignOut();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-xs font-semibold text-white"
              >
                <LogOut className="w-3.5 h-3.5" />
                Switch / Create Another Household
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
