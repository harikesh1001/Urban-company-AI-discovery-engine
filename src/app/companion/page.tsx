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

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 15_000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default function HomeCareCompanionPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [serviceRecords, setServiceRecords] = useState<any[]>([]);
  const [checklistItems, setChecklistItems] = useState<any[]>([]);
  const [nextNeeds, setNextNeeds] = useState<any[]>([]);
  const [interactions, setInteractions] = useState<any[]>([]);

  const [activeTab, setActiveTab] = useState<CompanionTab>("dashboard");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Onboarding form
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [homeSize, setHomeSize] = useState("");
  const [householdType, setHouseholdType] = useState("");
  const [aiConsentAccepted, setAiConsentAccepted] = useState(false);
  const [onboardingBusy, setOnboardingBusy] = useState<"create" | "demo" | null>(null);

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
  const [savingService, setSavingService] = useState(false);

  // Custom checklist instruction
  const [customChecklistTitle, setCustomChecklistTitle] = useState("");
  const [customChecklistGuidance, setCustomChecklistGuidance] = useState("");
  const [customChecklistCategory, setCustomChecklistCategory] =
    useState("AC_APPLIANCE");
  const [savingChecklist, setSavingChecklist] = useState(false);

  // AI Companion
  const [question, setQuestion] = useState("");
  const [askingAi, setAskingAi] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<any>(null);

  // Next-Need Planner
  const [planTitle, setPlanTitle] = useState("");
  const [planCategory, setPlanCategory] = useState("AC_APPLIANCE");
  const [planDate, setPlanDate] = useState("");
  const [planNote, setPlanNote] = useState("");
  const [savingPlan, setSavingPlan] = useState(false);

  const applyDashboard = useCallback((dashboard: any) => {
    setProfile(dashboard?.profile ?? null);
    setServiceRecords(dashboard?.serviceRecords ?? []);
    setChecklistItems(dashboard?.checklistItems ?? []);
    setNextNeeds(dashboard?.nextNeeds ?? []);
    setInteractions(dashboard?.interactions ?? []);
  }, []);

  const loadDashboard = useCallback(
    async (recordVisit = false) => {
      setLoading(true);
      try {
        const url = recordVisit
          ? "/api/companion/profile?recordVisit=true"
          : "/api/companion/profile";
        const res = await fetchWithTimeout(url, { cache: "no-store" });
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        applyDashboard(data.dashboard ?? null);
      } catch {
        setErrorMessage("Could not load household session. Please refresh.");
      } finally {
        setLoading(false);
      }
    },
    [applyDashboard]
  );

  useEffect(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  async function handleOnboard(mode: "create" | "demo") {
    setErrorMessage(null);
    setStatusMessage(null);
    setOnboardingBusy(mode);
    try {
      const res = await fetchWithTimeout("/api/companion/profile", {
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
      applyDashboard(data.dashboard);
      setActiveTab("dashboard");
      setStatusMessage(
        mode === "demo"
          ? "Loaded isolated Demo Household (synthetic sample records only)."
          : "Private household workspace created. Add your first service record below."
      );
    } catch {
      setErrorMessage("Network error while creating household profile.");
    } finally {
      setOnboardingBusy(null);
    }
  }

  async function handleSignOut() {
    await fetchWithTimeout("/api/companion/profile", { method: "DELETE" });
    setAuthenticated(false);
    applyDashboard(null);
    setLatestAnswer(null);
    setStatusMessage("Signed out of household session.");
  }

  async function handleSaveServiceRecord(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSavingService(true);

    try {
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

      const res = await fetchWithTimeout("/api/companion/services", {
        method: editingRecordId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Could not save service record.");
        return;
      }

      if (editingRecordId && data.record) {
        setServiceRecords((prev) =>
          prev.map((r) => (r.id === data.record.id ? data.record : r))
        );
        setStatusMessage("Service record updated.");
      } else if (data.record) {
        setServiceRecords((prev) => [data.record, ...prev]);
        if (Array.isArray(data.createdChecklists)) {
          setChecklistItems((prev) => [...data.createdChecklists, ...prev]);
        }
        setStatusMessage(
          "Service record saved and grounded post-service care checklists added."
        );
      }

      setEditingRecordId(null);
      setSvcTitle("");
      setSvcProvider("");
      setSvcDescription("");
      setSvcNotes("");
      setSvcRefUrl("");
      setSvcWarrantyTerms("");
      setSvcWarrantyExpires("");
    } catch {
      setErrorMessage("Failed to save service record.");
    } finally {
      setSavingService(false);
    }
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
    setErrorMessage(null);
    const res = await fetchWithTimeout(
      `/api/companion/services?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setServiceRecords((prev) => prev.filter((r) => r.id !== id));
      setChecklistItems((prev) =>
        prev
          .filter(
            (c) =>
              !(
                c.serviceRecordId === id &&
                c.contentOrigin !== "CUSTOMER_ENTERED"
              )
          )
          .map((c) =>
            c.serviceRecordId === id ? { ...c, serviceRecordId: null } : c
          )
      );
      setStatusMessage("Service record and auto-generated checklists removed.");
    } else {
      setErrorMessage("Could not delete service record.");
    }
  }

  async function handleToggleChecklist(id: string, isCompleted: boolean) {
    setChecklistItems((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isCompleted } : c))
    );
    const res = await fetchWithTimeout("/api/companion/checklists", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isCompleted }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.item) {
        setChecklistItems((prev) =>
          prev.map((c) => (c.id === id ? data.item : c))
        );
      }
    } else {
      setChecklistItems((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, isCompleted: !isCompleted } : c
        )
      );
      setErrorMessage("Could not update checklist item.");
    }
  }

  async function handleAddCustomChecklist(e: React.FormEvent) {
    e.preventDefault();
    setSavingChecklist(true);
    try {
      const res = await fetchWithTimeout("/api/companion/checklists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: customChecklistCategory,
          title: customChecklistTitle,
          guidanceText: customChecklistGuidance,
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setChecklistItems((prev) => [data.item, ...prev]);
        setCustomChecklistTitle("");
        setCustomChecklistGuidance("");
        setStatusMessage("Saved your custom care instruction.");
      } else {
        setErrorMessage(data.error || "Failed to save care instruction.");
      }
    } finally {
      setSavingChecklist(false);
    }
  }

  async function handleAskCompanion(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setAskingAi(true);
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/ask", {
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
      setInteractions((prev) => [
        {
          id: data.interactionId,
          question: question.trim(),
          answerText: data.answerText,
          answerClassification: data.answerClassification,
          userRating: null,
        },
        ...prev,
      ]);
      setQuestion("");
    } catch {
      setErrorMessage("AI Companion request timed out or failed.");
    } finally {
      setAskingAi(false);
    }
  }

  async function handleRateInteraction(interactionId: string, userRating: number) {
    const res = await fetchWithTimeout("/api/companion/ask", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interactionId, userRating }),
    });
    if (res.ok) {
      setInteractions((prev) =>
        prev.map((i) => (i.id === interactionId ? { ...i, userRating } : i))
      );
      setStatusMessage(`Saved ${userRating}/5 helpfulness rating.`);
    }
  }

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const res = await fetchWithTimeout("/api/companion/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: planCategory,
          title: planTitle,
          plannedDate: planDate,
          reminderNote: planNote || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.plan) {
        setNextNeeds((prev) => [...prev, data.plan]);
        setPlanTitle("");
        setPlanDate("");
        setPlanNote("");
        setStatusMessage("Added customer-controlled future need.");
      } else {
        setErrorMessage(data.error || "Failed to save planned need.");
      }
    } finally {
      setSavingPlan(false);
    }
  }

  async function handlePlanStatus(
    id: string,
    status: "PLANNED" | "COMPLETED" | "DISMISSED"
  ) {
    const res = await fetchWithTimeout("/api/companion/planner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setNextNeeds((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status } : p))
      );
    }
  }

  async function handleDeletePlan(id: string) {
    const res = await fetchWithTimeout(
      `/api/companion/planner?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setNextNeeds((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6">
        <header className="mb-4 pb-4 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight">
                Home Care &amp; Recovery Companion
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                MVP Prototype
              </span>
              {profile?.isDemo && (
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-50 text-amber-900 border border-amber-300">
                  DEMO / SYNTHETIC DATA
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Keep your home service history, technician notes, and post-service care checklists in one private household workspace.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              ← Discovery Engine
            </Link>
            {authenticated && (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Switch / New Household
              </button>
            )}
          </div>
        </header>

        <div className="mb-5 p-3 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700">
          <strong>Prototype Notice:</strong> Independent educational prototype (not an official Urban Company app). No automatic bookings, no promotional pricing, and no medical or technical fault diagnosis—your saved household records stay isolated to your browser session.
        </div>

        {statusMessage && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm">
            {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="space-y-4 animate-pulse py-4">
            <div className="grid sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-slate-200 rounded-xl" />
              ))}
            </div>
            <div className="h-48 bg-slate-200 rounded-xl" />
          </div>
        ) : !authenticated ? (
          <section className="grid gap-6 md:grid-cols-2">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  Option 1 • Private Workspace
                </span>
                <h2 className="text-lg font-semibold mt-0.5">
                  Create Your Private Household
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Start with an empty, private household space. Only you can view or edit your saved service records, checklists, and reminders.
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Household Name or Nickname *
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Indiranagar 2BHK"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiConsentAccepted}
                    onChange={(e) => setAiConsentAccepted(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong>Transparent Data &amp; AI Usage Disclosure:</strong> I understand my saved service records are scoped strictly to my household session, AI answers distinguish saved facts from suggestions, and this tool never diagnoses safety faults or verifies official provider warranties.
                  </span>
                </label>
                <button
                  type="button"
                  disabled={onboardingBusy !== null}
                  onClick={() => handleOnboard("create")}
                  className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {onboardingBusy === "create"
                    ? "Creating Workspace..."
                    : "Create Private Household"}
                </button>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                  Option 2 • Synthetic Preview
                </span>
                <h2 className="text-lg font-semibold mt-0.5">
                  Try Demo Household (Synthetic Data)
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Launch an isolated demo workspace pre-filled with clearly labeled <strong>synthetic sample records</strong> (AC service, deep cleaning, and RO filter check) so you can explore every tab immediately.
                </p>
                <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 mt-4">
                  <li>Clearly badged <code>DEMO / SYNTHETIC DATA</code></li>
                  <li>Strictly isolated from real household sessions</li>
                  <li>Safe to edit, delete, or test AI safety guardrails</li>
                </ul>
              </div>
              <button
                type="button"
                disabled={onboardingBusy !== null}
                onClick={() => handleOnboard("demo")}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {onboardingBusy === "demo"
                  ? "Loading Demo Household..."
                  : "Load Demo Household (Synthetic Data)"}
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
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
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
                      {profile?.displayName}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      {[profile?.city, profile?.homeSize, profile?.householdType]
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
                      type="button"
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
                      type="button"
                      onClick={() => setActiveTab("care")}
                      className="text-xs font-medium text-indigo-600 hover:underline mt-1"
                    >
                      Review post-service recovery →
                    </button>
                  </div>
                </section>

                {/* Guided First Service Record Banner when empty */}
                {serviceRecords.length === 0 && (
                  <section className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 space-y-3">
                    <h2 className="text-base font-semibold text-indigo-950">
                      Get Started: Log Your First Service Record
                    </h2>
                    <p className="text-xs text-indigo-900">
                      What happens after you add a service record:
                    </p>
                    <ol className="text-xs text-indigo-900 list-decimal pl-4 space-y-1">
                      <li>
                        Your record is saved strictly to your private Service Memory (<code>CUSTOMER_ENTERED</code>).
                      </li>
                      <li>
                        Grounded post-service Care &amp; Recovery checklists are added with source citations and a provider-terms warranty disclaimer.
                      </li>
                      <li>
                        You can ask the AI Companion questions about your saved history or set your own Next-Need reminder date.
                      </li>
                    </ol>
                    <button
                      type="button"
                      onClick={() => setActiveTab("memory")}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      + Log Your First Service Record
                    </button>
                  </section>
                )}

                <section className="bg-white p-5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-semibold">
                      Household Service Timeline
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("memory")}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      + Add Service Record
                    </button>
                  </div>
                  {serviceRecords.length === 0 ? (
                    <p className="text-sm text-slate-600 py-3">
                      No service records yet. We never invent past history.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {serviceRecords.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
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
                            type="button"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Reference / Receipt Link (optional, https://)
                    </label>
                    <input
                      type="url"
                      value={svcRefUrl}
                      onChange={(e) => setSvcRefUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingService}
                      className="flex-1 py-2 px-3 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {savingService
                        ? "Saving..."
                        : editingRecordId
                          ? "Save Changes"
                          : "Save Service Record"}
                    </button>
                    {editingRecordId && (
                      <button
                        type="button"
                        onClick={() => setEditingRecordId(null)}
                        className="py-2 px-3 rounded-lg text-sm font-medium bg-slate-100 text-slate-700"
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
                              type="button"
                              onClick={() => startEditRecord(rec)}
                              className="text-indigo-600 hover:underline font-medium"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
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
                  <strong>Warranty &amp; Safety Disclaimer:</strong> Post-service checklists use general home care practices with citations. Warranty or re-service eligibility depends strictly on your actual service provider or manufacturer terms.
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
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={customChecklistGuidance}
                    onChange={(e) => setCustomChecklistGuidance(e.target.value)}
                    placeholder="Specific instruction shared by technician or manufacturer manual"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={savingChecklist}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {savingChecklist ? "Saving..." : "Save Instruction"}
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
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="submit"
                      disabled={askingAi}
                      className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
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
                          Sourced Guidance &amp; Policy Disclaimers (SOURCED_INFO)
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
                            type="button"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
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
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingPlan}
                    className="w-full py-2 px-3 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {savingPlan ? "Saving..." : "Save Future Need"}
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
                                type="button"
                                onClick={() =>
                                  handlePlanStatus(plan.id, "COMPLETED")
                                }
                                className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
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
                            type="button"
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
