"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  DatabaseZap,
  Library,
  CheckSquare,
  Layers,
  Target,
  ShieldCheck,
  Bot,
  Home,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";

export type WorkspaceSection =
  | "overview"
  | "collection"
  | "library"
  | "review"
  | "themes"
  | "opportunities"
  | "evaluation"
  | "copilot";

interface NavGroup {
  label: string;
  items: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }>;
}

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

  const navGroups: NavGroup[] = [
    {
      label: "Workspace",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
      ],
    },
    {
      label: "Research Workflow",
      items: [
        {
          id: "collection",
          label: "Evidence Collection",
          icon: DatabaseZap,
          badge: badges?.collection,
        },
        {
          id: "library",
          label: "Evidence Library",
          icon: Library,
          badge: badges?.library,
        },
        {
          id: "review",
          label: "Classification & Review",
          icon: CheckSquare,
          badge: badges?.review,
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
          id: "evaluation",
          label: "Evaluation & Quality",
          icon: ShieldCheck,
          badge: badges?.evaluation,
        },
      ],
    },
    {
      label: "Tools",
      items: [
        { id: "copilot", label: "Research Copilot", icon: Bot },
      ],
    },
  ];

  const handleNavClick = (id: WorkspaceSection) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-slate-200">
        <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Urban Company
        </div>
        <div className="text-base font-bold text-slate-900 mt-0.5">
          Discovery Engine
        </div>
        <div className="mt-2">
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
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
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

              {group.label === "Tools" && (
                <Link
                  href="/companion"
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 border border-transparent transition-colors"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Home className="w-4 h-4 shrink-0 text-slate-400" />
                    <span className="truncate">Home Care Companion</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </Link>
              )}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 text-[11px] text-slate-500">
        Provenance-preserving research &amp; MVP validation workspace
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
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

      {/* Main content area */}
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
              Urban Company Discovery Engine
            </span>
          </div>
          <Link
            href="/companion"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Companion →
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
