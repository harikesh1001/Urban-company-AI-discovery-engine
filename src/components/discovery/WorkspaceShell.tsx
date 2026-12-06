"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  PieChart,
  DatabaseZap,
  Library,
  Sparkles,
  CheckSquare,
  Layers,
  Target,
  FlaskConical,
  Home,
  Compass,
  Bot,
  ShieldCheck,
  Menu,
  X,
  ArrowUpRight,
  ChevronRight,
} from "lucide-react";

export type WorkspaceSection =
  | "overview"
  | "coverage"
  | "collection"
  | "library"
  | "ai_classification"
  | "review"
  | "journey"
  | "themes"
  | "opportunities"
  | "experiments"
  | "product_concept"
  | "copilot"
  | "evaluation";

const SECTION_META: Record<
  WorkspaceSection,
  { group: string; label: string }
> = {
  overview: { group: "Workspace", label: "Research Overview" },
  coverage: { group: "Workspace", label: "Research Coverage" },
  collection: { group: "Research Pipeline", label: "Evidence Collection" },
  library: { group: "Research Pipeline", label: "Evidence Explorer" },
  ai_classification: { group: "Research Pipeline", label: "AI Classification" },
  review: { group: "Research Pipeline", label: "Human Review" },
  journey: { group: "Research Pipeline", label: "Customer Journey" },
  themes: { group: "Research Pipeline", label: "Themes & Insights" },
  opportunities: { group: "Research Pipeline", label: "Product Opportunities" },
  experiments: { group: "Research Pipeline", label: "Research Evaluation & Validation" },
  product_concept: { group: "Product", label: "Product Concept & Features" },
  copilot: { group: "Tools", label: "Research Copilot" },
  evaluation: { group: "Tools", label: "Data Quality & Evaluation" },
};

interface WorkspaceShellProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  readOnlyMode: boolean;
  badges?: Partial<Record<WorkspaceSection, string | number>>;
  children: React.ReactNode;
}

export function WorkspaceShell({
  activeSection,
  onSelectSection,
  readOnlyMode,
  badges,
  children,
}: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups: Array<{
    label: string;
    items: Array<{
      id?: WorkspaceSection;
      href?: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string | number;
    }>;
  }> = [
    {
      label: "Workspace",
      items: [
        { id: "overview", label: "Research Overview", icon: LayoutDashboard },
        { id: "coverage", label: "Research Coverage", icon: PieChart },
      ],
    },
    {
      label: "Research Pipeline",
      items: [
        {
          id: "collection",
          label: "Evidence Collection",
          icon: DatabaseZap,
          badge: badges?.collection,
        },
        {
          id: "library",
          label: "Evidence Explorer",
          icon: Library,
          badge: badges?.library,
        },
        {
          id: "ai_classification",
          label: "AI Classification",
          icon: Sparkles,
          badge: badges?.ai_classification,
        },
        {
          id: "review",
          label: "Human Review",
          icon: CheckSquare,
          badge: badges?.review,
        },
        {
          id: "journey",
          label: "Customer Journey",
          icon: Compass,
        },
        {
          id: "themes",
          label: "Themes & Insights",
          icon: Layers,
          badge: badges?.themes,
        },
        {
          id: "opportunities",
          label: "Product Opportunities",
          icon: Target,
          badge: badges?.opportunities,
        },
        {
          id: "experiments",
          label: "Research Evaluation & Validation",
          icon: FlaskConical,
          badge: badges?.experiments,
        },
      ],
    },
    {
      label: "Product",
      items: [
        {
          href: "/companion",
          label: "Home Care Companion",
          icon: Home,
        },
        {
          id: "product_concept",
          label: "Product Concept & Features",
          icon: Compass,
        },
      ],
    },
    {
      label: "Tools",
      items: [
        { id: "copilot", label: "Research Copilot", icon: Bot },
        {
          id: "evaluation",
          label: "Data Quality & Evaluation",
          icon: ShieldCheck,
        },
      ],
    },
  ];

  const handleNavClick = (id: WorkspaceSection) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  const currentMeta = SECTION_META[activeSection];

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
            UC
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              Urban Company
            </div>
            <div className="text-sm font-bold text-slate-900 leading-tight">
              Discovery Engine
            </div>
          </div>
        </div>
        <div className="mt-2.5">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${
              readOnlyMode
                ? "bg-amber-50 text-amber-800 border border-amber-200"
                : "bg-emerald-50 text-emerald-800 border border-emerald-200"
            }`}
          >
            {readOnlyMode ? "Read-Only Public Mode" : "Local Researcher Admin"}
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                if (item.href) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 border border-transparent transition-colors"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0 text-indigo-600" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </Link>
                  );
                }

                const id = item.id!;
                const isActive = activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavClick(id)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                        : "text-slate-700 hover:bg-slate-100 border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-indigo-600" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`ml-2 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                          isActive
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 text-[11px] text-slate-500">
        Evidence-led retention intelligence &amp; Home Care Companion
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-3 right-3 p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="font-semibold text-sm text-slate-900">
              UC Discovery Engine
            </span>
          </div>
          <Link
            href="/companion"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Companion App →
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
            <span>{currentMeta.group}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-medium text-slate-800">
              {currentMeta.label}
            </span>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
