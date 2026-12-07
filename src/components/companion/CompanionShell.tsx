"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Home,
  Wrench,
  Sparkles,
  User,
  RotateCcw,
  LogOut,
  X,
  ArrowLeft,
  Wifi,
  Battery,
  Signal,
  Compass,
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
  onStartTour?: () => void;
  leftPanel?: React.ReactNode;
  rightPanel?: React.ReactNode;
  activeTourTarget?: string | null;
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
  { id: "my_home", label: "My Home", icon: Wrench },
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
  onStartTour,
  leftPanel,
  rightPanel,
  activeTourTarget,
  statusMessage,
  errorMessage,
  onClearMessages,
  children,
}: CompanionShellProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const isChatMode = authenticated && activeDestination === "ai_companion";

  return (
    <div className="min-h-[100dvh] w-full bg-slate-50 md:bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] md:from-slate-800 md:via-neutral-950 md:to-black md:flex md:items-center md:justify-center md:gap-5 xl:gap-7 md:p-4 lg:p-6 relative overflow-x-hidden">
      {/* Subtle Desktop Presentation Chrome (hidden on mobile) */}
      <div className="hidden md:flex fixed top-4 left-5 z-10 items-center gap-2.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-slate-200 backdrop-blur transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Research Workspace
        </Link>
        {authenticated && !leftPanel && onStartTour && (
          <button
            type="button"
            onClick={onStartTour}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-600/90 hover:bg-purple-500 text-xs font-semibold text-white backdrop-blur transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            Guided Scenarios
          </button>
        )}
      </div>

      {/* Left-Side Desktop Walkthrough Panel */}
      {leftPanel}

      <div className="hidden lg:flex fixed bottom-4 right-5 z-10 items-center gap-2 text-[11px] text-slate-400">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        <span>Mobile View • 390 × 844</span>
      </div>

      {/* Smartphone Frame on Desktop / Full-Screen App on Mobile */}
      <div
        data-phone-frame="true"
        className="w-full h-[100dvh] md:w-[390px] md:h-[min(844px,calc(100dvh-2.5rem))] md:rounded-[44px] md:border-[10px] md:border-neutral-900 md:shadow-[0_28px_75px_-15px_rgba(0,0,0,0.8)] md:ring-1 md:ring-white/15 bg-slate-50 text-slate-900 flex flex-col relative overflow-hidden shrink-0"
      >
        {/* Realistic Mobile Status Bar */}
        <div
          aria-hidden="true"
          className="shrink-0 bg-white pt-[env(safe-area-inset-top)]"
        >
          <div className="h-7 px-5 flex items-center justify-between text-[11px] font-semibold text-slate-900 select-none">
            <span className="tabular-nums tracking-tight">9:41</span>
            <div className="hidden md:block w-24 h-4 bg-neutral-950 rounded-full" />
            <div className="flex items-center gap-1.5 text-slate-800">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {/* Mobile App Header */}
        <header className="shrink-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neutral-950 text-white flex items-center justify-center text-xs font-extrabold shrink-0 shadow-xs">
              UC
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-slate-900 truncate leading-tight">
                Home Care
              </div>
              <div className="text-[11px] text-slate-500 truncate leading-tight">
                {profile?.city || "Urban Company Companion"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authenticated ? (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label="Household Profile and Help"
                className="inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 min-h-[36px]"
              >
                <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                  <User className="w-3 h-3" />
                </span>
                <span className="max-w-[100px] truncate">
                  {profile?.displayName || "Household"}
                </span>
              </button>
            ) : (
              <Link
                href="/"
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-slate-200 text-[11px] font-medium text-slate-600"
              >
                <ArrowLeft className="w-3 h-3" />
                Research
              </Link>
            )}
          </div>
        </header>

        {/* Inline Toast / Status Banner */}
        {(statusMessage || errorMessage) && (
          <div className="shrink-0 px-4 pt-3 bg-slate-50">
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-2xl border text-xs flex items-center justify-between gap-2 shadow-2xs ${
                errorMessage
                  ? "bg-red-50 border-red-200 text-red-900"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              <span className="leading-snug">{errorMessage || statusMessage}</span>
              <button
                type="button"
                onClick={onClearMessages}
                aria-label="Dismiss notification"
                className="p-1 text-current opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Scrollable App Body (Chat view manages its own scroll + sticky composer) */}
        {isChatMode ? (
          <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {children}
          </main>
        ) : (
          <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 pt-4 pb-6 space-y-5">
            {children}

            <footer className="pt-4 pb-2 text-[10px] leading-relaxed text-slate-400 text-center space-y-1">
              <p>
                Urban Company Home Care • Saved per household session.
              </p>
              <Link
                href="/"
                className="inline-block text-purple-700 font-semibold hover:underline"
              >
                Open Research Workspace →
              </Link>
            </footer>
          </main>
        )}

        {/* Consolidated 3-Destination Mobile Bottom Navigation Bar */}
        {authenticated && (
          <nav
            aria-label="Primary navigation"
            className="shrink-0 z-20 bg-white/95 backdrop-blur border-t border-slate-200 grid grid-cols-3 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeDestination === item.id;
              const targetKey =
                item.id === "my_home"
                  ? "nav-my-home"
                  : item.id === "ai_companion"
                    ? "nav-ai-companion"
                    : "nav-home";
              const isHighlighted = activeTourTarget === targetKey;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour-target={targetKey}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onNavigate(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[50px] rounded-xl text-[11px] font-semibold transition-all ${
                    active
                      ? "text-purple-700"
                      : "text-slate-500 hover:text-slate-800"
                  } ${isHighlighted ? "ring-2 ring-purple-600 bg-purple-50/70" : ""}`}
                >
                  <span
                    className={`px-4 py-1 rounded-full transition-colors ${
                      active ? "bg-purple-100/90 text-purple-700" : ""
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="truncate max-w-full px-1">{item.label}</span>
                  {item.id === "my_home" && openIssuesCount > 0 && (
                    <span className="absolute top-1 right-6 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                      {openIssuesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Household Profile & Help Bottom Sheet (contained inside phone frame) */}
        {profileOpen && authenticated && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Household Profile and Help"
            className="absolute inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) setProfileOpen(false);
            }}
          >
            <div className="bg-white w-full rounded-t-3xl border-t border-slate-200 shadow-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
              <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto -mt-1" />

              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Household Profile &amp; Help
                </h2>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  aria-label="Close profile dialog"
                  className="p-2 -mr-1 rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 truncate">
                    {profile?.displayName}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-800 shrink-0">
                    {profile?.isDemo ? "Sample Household" : "My Household"}
                  </span>
                </div>
                <div className="text-slate-600">
                  {profile?.city} • {profile?.homeSize || "Home size not set"} •{" "}
                  {profile?.householdType || "Household"}
                </div>
                <div className="text-[11px] text-slate-500 pt-1 leading-relaxed">
                  {profile?.isDemo
                    ? "Includes sample household data for exploration. Live Urban Company booking, payment, dispatch, and support systems are not connected."
                    : "Records are saved in PostgreSQL (Supabase) and isolated to your session cookie. Live Urban Company booking, payment, dispatch, and support systems are not connected."}
                </div>
              </div>

              <div className="space-y-2.5">
                {onStartTour && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onStartTour();
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-purple-50 border border-purple-200 hover:bg-purple-100 text-xs font-semibold text-purple-900 min-h-[44px]"
                  >
                    <Compass className="w-4 h-4 text-purple-700" />
                    Guided Scenarios / How to use
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    setProfileOpen(false);
                    await onResetDemo();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 min-h-[44px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {profile?.isDemo
                    ? "Reset Sample Household"
                    : "Explore Sample Household"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setProfileOpen(false);
                    await onSignOut();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-neutral-950 hover:bg-neutral-800 text-xs font-semibold text-white min-h-[44px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Switch / Create Another Household
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right-Side Desktop Product Value Panel */}
      {rightPanel}
    </div>
  );
}
