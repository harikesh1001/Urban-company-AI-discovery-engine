"use client";

import React, { useCallback, useEffect, useState } from "react";

import Link from "next/link";
type CompanionTab =
  | "dashboard"
  | "memory"
  | "care"
  | "companion"
  | "planner";

const CATEGORY_OPTIONS = [
  { value: "AC_APPLIANCE", label: "AC & Appliances" },
  { value: "HOME_CLEANING", label: "Home Cleaning" },
  { value: "SALON_SPA", label: "Salon & Personal Care" },
  { value: "REPAIR_MAINTENANCE", label: "Repairs & Maintenance" },
  { value: "MULTI_CATEGORY", label: "Multi-Category Visit" },
  { value: "OTHER_OR_UNSPECIFIED", label: "Other Household Service" },
];

export default function HomeCareCompanionPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [dashboard, setDashboard] = useState_<any>(null);
  const [activeTab, setActiveTab] = useState<CompanionTab>("dashboard");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Onboarding form
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [homeSize, setHomeSize] = useState("");
  const [householdType, setHouseholdType] = useState("");
  const [aiConsentAccepted, setAiConsentAccepted] = useState(false);

  // Service Memory form (Create or Edit)
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [svcCategory, setSvcCategory] = useState("AC_APPLIANCE");
  const [svcTitle, setSvcTitle] = useState("");
  const [svcDate, setSvcDate] = useState(new Date().toISOString().slice(0, 10));
  const [svcProvider, setSvcProvider] = useState("");
  const [svcDescription, setSvcDescription] = useState("");
  const [svcNotes, setSvcNotes] = useState("");
  const [svcRefUrl, setSvcRefUrl] = useState("");
  const [svcWarrantyTerms, setSvcWarrantyTerms] = useState("");
  const [svcWarrantyExpires, setSvcWarrantyExpires] = useState("");

  // Custom checklist instruction
  const [customChecklistTitle, setCustomChecklistTitle] = useState("");
  const [customChecklistGuidance, setCustomChecklistGuidance] = useState("");
  const [customChecklistCategory, setCustomChecklistCategory] =
    useState("AC_APPLIANCE");

  // AI Companion
  const [question, setQuestion] = useState("");
  const [askingAi, setAskingAi] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<any>(null);

  // Next-Need Planner
  const [planTitle, setPlanTitle] = useState("");
  const [planCategory, setPlanCategory] = useState("AC_APPLIANCE");
  const [planDate, setPlanDate] = useState("");
  const [planNote, setPlanNote] = useState("");

  const loadDashboard = useCallback(async (recordVisit = false) => {
    setLoading(true);
    try {
      const url = recordVisit
        ? "/api/companion/profile?recordVisit=true"
        : "/api/companion/profile";
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      setDashboard(data.dashboard ?? null);
    } catch {
      setErrorMessage("Could not load household session.");
    } finally {
      setLoading(false);
    }
  }, [setDashboard]);

  useEffect(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  async function handleOnboard(mode: "create" | "demo") {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/companion/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "demo"
            ? { mode: "demo", demoScenarioKey: "SYNTHETIC_DEMO_HOUSEHOLD" }
            : {
                mode: "create",
                displayName,
                city,
                homeSize,
                householdType,
                aiConsentAccepted,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Onboarding failed");
        return;
      }
      setAuthenticated(true);
      setDashboard(data.dashboard);
      setStatusMessage(
        mode === "demo"
          ? "Loaded isolated Demo Household (synthetic sample records only)."
          : "Household profile created with private session isolation."
      );
    } catch {
      setErrorMessage("Network error while creating household profile.");
    }
  }

  async function handleSignOut() {
    await fetch("/api/companion/profile", { method: "DELETE" });
    setAuthenticated(false);
    setDashboard(null);
    setLatestAnswer(null);
    setStatusMessage("Signed out of household session.");
  }

  async function handleSaveServiceRecord(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const payload = {
      id: editingRecordId ?? undefined,
      category: svcCategory,
      title: svcTitle,
      serviceDate: svcDate,
      providerOrBrand: svcProvider || undefined,
      description: svcDescription,
      customerNotes: svcNotes || undefined,
      referenceUrl: svcRefUrl || undefined,
      warrantyTerms: svcWarrantyTerms || undefined,
      warrantyExpiresAt: svcWarrantyExpires || undefined,
    };

    const res = await fetch("/api/companion/services", {
      method: editingRecordId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || "Could not save service record.");
      return;
    }

    setEditingRecordId(null);
    setSvcTitle("");
    setSvcProvider("");
    setSvcDescription("");
    setSvcNotes("");
    setSvcRefUrl("");
    setSvcWarrantyTerms("");
    setSvcWarrantyExpires("");
    setStatusMessage(
      editingRecordId
        ? "Service record updated."
        : "Service record saved and grounded post-service care checklists added."
    );
    await loadDashboard(false);
  }

  function startEditRecord(rec: any) {
    setEditingRecordId(rec.id);
    setSvcCategory(rec.category);
    setSvcTitle(rec.title);
    setSvcDate(String(rec.serviceDate).slice(0, 10));
    setSvcProvider(rec.providerOrBrand ?? "");
    setSvcDescription(rec.description);
    setSvcNotes(rec.customerNotes ?? "");
    setSvcRefUrl(rec.referenceUrl ?? "");
    setSvcWarrantyTerms(rec.warrantyTerms ?? "");
    setSvcWarrantyExpires(
      rec.warrantyExpiresAt ? String(rec.warrantyExpiresAt).slice(0, 10) : ""
    );
    setActiveTab("memory");
  }

  async function handleDeleteRecord(id: string) {
    const res = await fetch(`/api/companion/services?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setStatusMessage("Service record removed.");
      await loadDashboard(false);
    }
  }

  async function handleToggleChecklist(id: string, isCompleted: boolean) {
    const res = await fetch("/api/companion/checklists", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isCompleted }),
    });
    if (res.ok) {
      await loadDashboard(false);
    }
  }

  async function handleAddCustomChecklist(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/companion/checklists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: customChecklistCategory,
        title: customChecklistTitle,
        guidanceText: customChecklistGuidance,
      }),
    });
    if (res.ok) {
      setCustomChecklistTitle("");
      setCustomChecklistGuidance("");
      setStatusMessage("Saved your custom care instruction.");
      await loadDashboard(false);
    }
  }

  async function handleAskCompanion(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setAskingAi(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/companion/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Could not process question.");
        return;
      }
      setLatestAnswer(data);
      setQuestion("");
      await loadDashboard(false);
    } finally {
      setAskingAi(false);
    }
  }

  async function handleRateInteraction(interactionId: string, userRating: number) {
    const res = await fetch("/api/companion/ask", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interactionId, userRating }),
    });
    if (res.ok) {
      setStatusMessage(`Saved ${userRating}/5 helpfulness rating.`);
      await loadDashboard(false);
    }
  }

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/companion/planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: planCategory,
        title: planTitle,
        plannedDate: planDate,
        reminderNote: planNote || undefined,
      }),
    });
    if (res.ok) {
      setPlanTitle("");
      setPlanDate("");
      setPlanNote("");
      setStatusMessage("Added customer-controlled future need.");
      await loadDashboard(false);
    }
  }

  async function handlePlanStatus(
    id: string,
    status: "PLANNED" | "COMPLETED" | "DISMISSED"
  ) {
    const res = await fetch("/api/companion/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await loadDashboard(false);
    }
  }

  async function handleDeletePlan(id: string) {
    const res = await fetch(`/api/companion/planner?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadDashboard(false);
    }
  }

  const profile = dashboard?.profile;
  const serviceRecords: any[] = dashboard?.serviceRecords ?? [];
  const checklistItems: any[] = dashboard?.checklistItems ?? [];
  const nextNeeds: any[] = dashboard?.nextNeeds ?? [];
  const interactions: any[] = dashboard?.interactions ?? [];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6">
        <header className="mb-4 pb-4 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight">
                Home Care & Recovery Companion
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                Phase 9 Prototype
              </span>
              {profile?.isDemo && (
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  DEMO / SYNTHETIC DATA
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Customer-controlled service memory, grounded post-service checklists, and non-diagnostic recovery guidance.
            </p>
          </div>
          <div className="flex items-center gap-2">
                        <Link
              href="/"
              className="px-3 py-1.5 rounded-md text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              ← Discovery Engine
            </Link>
            {authenticated && (
              <button
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-md text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Switch / New Household
              </button>
            )}
          </div>
        </header>

        <div className="mb-5 p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
          <strong>Prototype Notice:</strong> Independent educational prototype (not an official Urban Company app). No automatic bookings, no promotional pricing, and no fault diagnosis—your saved household records stay isolated to your browser session.
        </div>

        {statusMessage && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-300 text-red-900 text-sm">
            {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading your Home Care Companion...
          </div>
        ) : !authenticated ? (
          <section className="grid gap-6 md:grid-cols-2">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h2 className="text-lg font-semibold mb-2">
                Create Your Household Profile
              </h2>
              <p className="text-sm text-slate-600 mb-4">
                Start with a blank, private household workspace. You enter and control every service record and reminder.
              </p>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Household Name *
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Indiranagar 2BHK"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      City (optional)
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Bengaluru"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Home Size (optional)
                    </label>
                    <input
                      type="text"
                      value={homeSize}
                      onChange={(e) => setHomeSize(e.target.value)}
                      placeholder="e.g., 2 BHK"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Household Context (optional)
                  </label>
                  <input
                    type="text"
                    value={householdType}
                    onChange={(e) => setHouseholdType(e.target.value)}
                    placeholder="e.g., Family with elderly parents"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiConsentAccepted}
                    onChange={(e) => setAiConsentAccepted(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Transparent Data & AI Usage Disclosure:</strong> I understand my saved service records are scoped strictly to my household session, AI answers distinguish saved facts from suggestions, and this tool never diagnoses safety faults or verifies official provider warranties.
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleOnboard("create")}
                  className="w-full py-2.5 px-4 rounded-md text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Create Private Household Workspace
                </button>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-semibold mb-2">
                  Explore with Demo Household
                </h2>
                <p className="text-sm text-slate-600 mb-4">
                  Want to inspect the flows right away? Launch an isolated demo household pre-populated with clearly labeled <strong>synthetic sample records</strong> (AC service, deep cleaning, and RO filter check).
                </p>
                <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 mb-6">
                  <li>Marked as <code>isDemo = true</code> in database & analytics</li>
                  <li>Isolated from any real household sessions</li>
                  <li>Demonstrates saved facts, grounded checklists, and safety guardrails</li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOnboard("demo")}
                className="w-full py-2.5 px-4 rounded-md text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                Load Demo Household (Synthetic Data)
              </button>
            </div>
          </section>
        ) : (
          <div>
            <nav className="flex flex-wrap gap-2 mb-6">
              {(
                [
                  { id: "dashboard", label: "Home Dashboard" },
                  {
                    id: "memory",
                    label: `Service Memory (${serviceRecords.length})`,
                  },
                  {
                    id: "care",
                    label: `Care & Recovery (${checklistItems.length})`,
                  },
                  { id: "companion", label: "AI Companion" },
                  {
                    id: "planner",
                    label: `Next-Need Planner (${nextNeeds.filter((n) => n.status === "PLANNED").length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>

            {activeTab === "dashboard" && (
              <div className="space-y-6">
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500">Household</div>
                    <div className="text-lg font-semibold mt-0.5">
                      {profile.displayName}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {[profile.city, profile.homeSize, profile.householdType]
                        .filter(Boolean)
                        .join(" • ") || "Private household workspace"}
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500">
                      Saved Service Records
                    </div>
                    <div className="text-2xl font-bold mt-0.5">
                      {serviceRecords.length}
                    </div>
                    <button
                      onClick={() => setActiveTab("memory")}
                      className="text-xs font-medium text-indigo-600 hover:underline mt-1"
                    >
                      + Add or edit service record
                    </button>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500">
                      Open Care Checklists / Planned Needs
                    </div>
                    <div className="text-2xl font-bold mt-0.5">
                      {checklistItems.filter((c) => !c.isCompleted).length} /{" "}
                      {nextNeeds.filter((n) => n.status === "PLANNED").length}
                    </div>
                    <button
                      onClick={() => setActiveTab("care")}
                      className="text-xs font-medium text-indigo-600 hover:underline mt-1"
                    >
                      Review post-service recovery →
                    </button>
                  </div>
                </section>

                <section className="bg-white p-5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-semibold">
                      Household Service Timeline
                    </h2>
                    <button
                      onClick={() => setActiveTab("memory")}
                      className="px-3 py-1 rounded text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      + Add Service Record
                    </button>
                  </div>
                  {serviceRecords.length === 0 ? (
                    <p className="text-sm text-slate-600 py-4">
                      No service records yet. Add your first service visit (AC, cleaning, salon, or repair) to build your household memory—we never invent past history.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {serviceRecords.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                CUSTOMER_ENTERED
                              </span>
                              <span className="text-xs text-slate-500">
                                {String(rec.serviceDate).slice(0, 10)} •{" "}
                                {rec.category.replace(/_/g, " ")}
                              </span>
                            </div>
                            <div className="font-medium text-sm mt-1">
                              {rec.title}
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              {rec.description}
                            </p>
                          </div>
                          <button
                            onClick={() => startEditRecord(rec)}
                            className="text-xs font-medium text-indigo-600 hover:underline self-start sm:self-center"
                          >
                            View / Edit
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {activeTab === "memory" && (
              <div className="grid gap-6 md:grid-cols-5">
                <form
                  onSubmit={handleSaveServiceRecord}
                  className="md:col-span-2 bg-white p-5 rounded-xl border border-slate-200 space-y-3 self-start"
                >
                  <h2 className="text-base font-semibold">
                    {editingRecordId
                      ? "Edit Service Record"
                      : "Add Service Record"}
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={svcCategory}
                      onChange={(e) => setSvcCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Service Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={svcTitle}
                      onChange={(e) => setSvcTitle(e.target.value)}
                      placeholder="e.g., Split AC Foam-Jet Service"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Service Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={svcDate}
                      onChange={(e) => setSvcDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Appliance / Brand / Provider (optional)
                    </label>
                    <input
                      type="text"
                      value={svcProvider}
                      onChange={(e) => setSvcProvider(e.target.value)}
                      placeholder="e.g., LG 1.5T Dual Inverter"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      What Was Done *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={svcDescription}
                      onChange={(e) => setSvcDescription(e.target.value)}
                      placeholder="Describe work completed, parts changed, or observations"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Personal Notes (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={svcNotes}
                      onChange={(e) => setSvcNotes(e.target.value)}
                      placeholder="e.g., Avoid acidic cleaners on matte fixtures"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Reference / Receipt Link (optional)
                    </label>
                    <input
                      type="text"
                      value={svcRefUrl}
                      onChange={(e) => setSvcRefUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Warranty Note (optional)
                      </label>
                      <input
                        type="text"
                        value={svcWarrantyTerms}
                        onChange={(e) => setSvcWarrantyTerms(e.target.value)}
                        placeholder="e.g., 30-day callback"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Warranty Expiry (optional)
                      </label>
                      <input
                        type="date"
                        value={svcWarrantyExpires}
                        onChange={(e) => setSvcWarrantyExpires(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 px-3 rounded-md text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      {editingRecordId ? "Save Changes" : "Save Service Record"}
                    </button>
                    {editingRecordId && (
                      <button
                        type="button"
                        onClick={() => setEditingRecordId(null)}
                        className="py-2 px-3 rounded-md text-sm font-medium bg-slate-100 text-slate-700"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="md:col-span-3 space-y-3">
                  {serviceRecords.length === 0 ? (
                    <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-600">
                      Your saved Service Memory records will appear here. Every item is tagged <code>CUSTOMER_ENTERED</code> so you always know what you recorded vs what AI suggests.
                    </div>
                  ) : (
                    serviceRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="bg-white p-4 rounded-xl border border-slate-200 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                {rec.contentOrigin}
                              </span>
                              <span className="text-xs text-slate-500">
                                {String(rec.serviceDate).slice(0, 10)} •{" "}
                                {rec.category.replace(/_/g, " ")}
                              </span>
                            </div>
                            <h3 className="font-semibold text-sm mt-1">
                              {rec.title}
                            </h3>
                          </div>
                          <div className="flex gap-2 text-xs">
                            <button
                              onClick={() => startEditRecord(rec)}
                              className="text-indigo-600 hover:underline font-medium"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(rec.id)}
                              className="text-red-600 hover:underline font-medium"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700">
                          {rec.description}
                        </p>
                        {rec.providerOrBrand && (
                          <div className="text-xs text-slate-600">
                            <strong>Provider / Appliance:</strong>{" "}
                            {rec.providerOrBrand}
                          </div>
                        )}
                        {rec.customerNotes && (
                          <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded">
                            <strong>Customer Notes:</strong> {rec.customerNotes}
                          </div>
                        )}
                        {rec.warrantyTerms && (
                          <div className="text-xs text-amber-900 bg-amber-50 p-2 rounded border border-amber-200">
                            <strong>Saved Warranty Note:</strong>{" "}
                            {rec.warrantyTerms}
                            {rec.warrantyExpiresAt
                              ? ` (Note date: ${String(rec.warrantyExpiresAt).slice(0, 10)})`
                              : ""}{" "}
                            — Verify against actual provider terms.
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "care" && (
              <div className="space-y-6">
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <strong>Warranty & Safety Disclaimer:</strong> Post-service checklists use general home care practices with citations. Warranty or re-service eligibility depends strictly on your actual service provider or manufacturer terms.
                </div>

                <div className="space-y-3">
                  {checklistItems.length === 0 ? (
                    <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-600">
                      Add a Service Memory record to generate grounded post-service checklists, or add your own custom household care instruction below.
                    </div>
                  ) : (
                    checklistItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white p-4 rounded-xl border border-slate-200 flex items-start gap-3"
                      >
                        <input
                          type="checkbox"
                          checked={item.isCompleted}
                          onChange={(e) =>
                            handleToggleChecklist(item.id, e.target.checked)
                          }
                          className="mt-1 h-4 w-4"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded ${
                                item.contentOrigin === "CUSTOMER_ENTERED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-sky-100 text-sky-800"
                              }`}
                            >
                              {item.contentOrigin}
                            </span>
                            <span className="text-xs text-slate-500">
                              {item.category.replace(/_/g, " ")}
                            </span>
                          </div>
                          <div
                            className={`text-sm font-medium mt-1 ${
                              item.isCompleted
                                ? "line-through text-slate-400"
                                : "text-slate-900"
                            }`}
                          >
                            {item.title}
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            {item.guidanceText}
                          </p>
                          <div className="text-[11px] text-slate-500 mt-1.5">
                            <strong>Source:</strong> {item.sourceCitation}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={handleAddCustomChecklist}
                  className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
                >
                  <h3 className="text-sm font-semibold">
                    Save Your Own Care Instruction
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <select
                      value={customChecklistCategory}
                      onChange={(e) =>
                        setCustomChecklistCategory(e.target.value)
                      }
                      className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={customChecklistTitle}
                      onChange={(e) => setCustomChecklistTitle(e.target.value)}
                      placeholder="Instruction title"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={customChecklistGuidance}
                    onChange={(e) => setCustomChecklistGuidance(e.target.value)}
                    placeholder="Specific instruction shared by technician or manufacturer manual"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Save Instruction
                  </button>
                </form>
              </div>
            )}

            {activeTab === "companion" && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAskCompanion}
                  className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
                >
                  <h2 className="text-base font-semibold">
                    Ask Your Home Care Companion
                  </h2>
                  <p className="text-xs text-slate-600">
                    Retrieves your saved Service Memory records first, separates saved facts from AI suggestions, and escalates safety-critical hazards to qualified professionals instead of diagnosing faults.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="e.g., When was my AC last serviced and what notes did I save?"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                    <button
                      type="submit"
                      disabled={askingAi}
                      className="px-4 py-2 rounded-md text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                    >
                      {askingAi ? "Checking Records..." : "Ask Companion"}
                    </button>
                  </div>
                </form>

                {latestAnswer && (
                  <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          latestAnswer.safetyEscalated
                            ? "bg-red-100 text-red-900 border border-red-300"
                            : latestAnswer.insufficientInfo
                              ? "bg-amber-100 text-amber-900 border border-amber-300"
                              : "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        {latestAnswer.answerClassification}
                      </span>
                      <span className="text-xs text-slate-500">
                        {latestAnswer.modelUsed} ({latestAnswer.generationSource})
                      </span>
                    </div>

                    <p className="text-sm text-slate-900 leading-relaxed">
                      {latestAnswer.answerText}
                    </p>

                    {latestAnswer.savedFacts?.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
                          Saved Household Facts (CUSTOMER_ENTERED)
                        </div>
                        {latestAnswer.savedFacts.map((fact: any) => (
                          <div
                            key={fact.recordId}
                            className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950"
                          >
                            <strong>{fact.title}</strong> ({fact.serviceDate}):{" "}
                            {fact.excerpt}
                          </div>
                        ))}
                      </div>
                    )}

                    {latestAnswer.sourcedInfo?.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-sky-800 uppercase tracking-wide">
                          Sourced Guidance & Policy Disclaimers (SOURCED_INFO)
                        </div>
                        {latestAnswer.sourcedInfo.map((src: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950"
                          >
                            {src.claim}{" "}
                            <span className="text-sky-700">
                              [{src.citation}]
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {latestAnswer.aiSuggestions?.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-purple-800 uppercase tracking-wide">
                          AI Organization Suggestions (AI_SUGGESTION)
                        </div>
                        <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                          {latestAnswer.aiSuggestions.map(
                            (s: string, idx: number) => (
                              <li key={idx}>{s}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs text-slate-500">
                        Was this answer helpful and appropriately cautious?
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            key={rating}
                            onClick={() =>
                              handleRateInteraction(
                                latestAnswer.interactionId,
                                rating
                              )
                            }
                            className="px-2 py-1 text-xs rounded border border-slate-300 hover:bg-slate-100"
                          >
                            {rating}★
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {interactions.length > 0 && (
                  <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                    <h3 className="text-sm font-semibold">
                      Recent Companion History
                    </h3>
                    {interactions.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1"
                      >
                        <div className="font-medium text-slate-900">
                          Q: {item.question}
                        </div>
                        <div className="text-slate-700">A: {item.answerText}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.answerClassification} •{" "}
                          {item.userRating
                            ? `Rated ${item.userRating}/5`
                            : "Not rated yet"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "planner" && (
              <div className="grid gap-6 md:grid-cols-5">
                <form
                  onSubmit={handleCreatePlan}
                  className="md:col-span-2 bg-white p-5 rounded-xl border border-slate-200 space-y-3 self-start"
                >
                  <h2 className="text-base font-semibold">
                    Add Customer-Chosen Future Need
                  </h2>
                  <p className="text-xs text-slate-600">
                    You choose the item and date. We never auto-infer due dates or send unsolicited booking prompts.
                  </p>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={planCategory}
                      onChange={(e) => setPlanCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Future Need Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={planTitle}
                      onChange={(e) => setPlanTitle(e.target.value)}
                      placeholder="e.g., Pre-summer AC filter rinse"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Your Chosen Target Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={planDate}
                      onChange={(e) => setPlanDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Personal Reminder Note (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={planNote}
                      onChange={(e) => setPlanNote(e.target.value)}
                      placeholder="Optional note for your household"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 px-3 rounded-md text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    Save Future Need
                  </button>
                </form>

                <div className="md:col-span-3 space-y-3">
                  {nextNeeds.length === 0 ? (
                    <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-600">
                      No future needs planned yet. Add your own target date when you want a reminder.
                    </div>
                  ) : (
                    nextNeeds.map((plan) => (
                      <div
                        key={plan.id}
                        className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-semibold px-2 py-0.5 rounded ${
                                plan.status === "PLANNED"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : plan.status === "COMPLETED"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {plan.status}
                            </span>
                            <span className="text-xs text-slate-500">
                              Target: {String(plan.plannedDate).slice(0, 10)} •{" "}
                              {plan.category.replace(/_/g, " ")}
                            </span>
                          </div>
                          <div className="font-medium text-sm mt-1">
                            {plan.title}
                          </div>
                          {plan.reminderNote && (
                            <p className="text-xs text-slate-600 mt-0.5">
                              {plan.reminderNote}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          {plan.status === "PLANNED" && (
                            <>
                              <button
                                onClick={() =>
                                  handlePlanStatus(plan.id, "COMPLETED")
                                }
                                className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                              >
                                Complete
                              </button>
                              <button
                                onClick={() =>
                                  handlePlanStatus(plan.id, "DISMISSED")
                                }
                                className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 border border-slate-200"
                              >
                                Dismiss
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleDeletePlan(plan.id)}
                            className="px-2.5 py-1 rounded bg-red-50 text-red-700 border border-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
