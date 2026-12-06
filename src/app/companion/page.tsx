"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Home,
  Wrench,
  CalendarClock,
  Sparkles,
  ShoppingBag,
  MapPin,
  Search,
  CheckCircle2,
  ShieldAlert,
  ChevronRight,
  Star,
  Plus,
  X,
} from "lucide-react";

type CompanionTab =
  | "home"
  | "my_home"
  | "planner"
  | "book"
  | "care_ai";

const CATEGORY_OPTIONS = [
  { value: "AC_APPLIANCE", label: "AC & Appliances", icon: "❄️" },
  { value: "HOME_CLEANING", label: "Home Cleaning", icon: "✨" },
  { value: "SALON_SPA", label: "Salon & Spa", icon: "💆" },
  { value: "REPAIR_MAINTENANCE", label: "Repairs & RO", icon: "🔧" },
  { value: "MULTI_CATEGORY", label: "Multi-Service", icon: "🏠" },
  { value: "OTHER_OR_UNSPECIFIED", label: "Other Care", icon: "📋" },
];

const FEATURED_PROTOTYPE_SERVICES = [
  {
    id: "svc-ac-foam",
    category: "AC_APPLIANCE",
    title: "Foam-Jet AC Service",
    duration: "60 mins",
    note: "Includes indoor coil wash & drain flush",
  },
  {
    id: "svc-bath-clean",
    category: "HOME_CLEANING",
    title: "Intense Bathroom Cleaning",
    duration: "75 mins",
    note: "Hard-water scale & grout sanitization",
  },
  {
    id: "svc-ro-check",
    category: "REPAIR_MAINTENANCE",
    title: "RO Water Purifier Checkup",
    duration: "45 mins",
    note: "TDS check & pre-filter inspection",
  },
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

  const [activeTab, setActiveTab] = useState<CompanionTab>("home");
  const [selectedCity, setSelectedCity] = useState("Bengaluru • Indiranagar");
  const [homeSearch, setHomeSearch] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Onboarding
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [homeSize, setHomeSize] = useState("");
  const [householdType, setHouseholdType] = useState("");
  const [aiConsentAccepted, setAiConsentAccepted] = useState(false);
  const [onboardingBusy, setOnboardingBusy] = useState<"create" | "demo" | null>(null);

  // Service Memory / My Home form
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [svcCategory, setSvcCategory] = useState("AC_APPLIANCE");
  const [svcTitle, setSvcTitle] = useState("");
  const [svcDate, setSvcDate] = useState(new Date().toISOString().slice(0, 10));
  const [svcProvider, setSvcProvider] = useState("");
  const [svcDescription, setSvcDescription] = useState("");
  const [svcNotes, setSvcNotes] = useState("");
  const [svcWarrantyTerms, setSvcWarrantyTerms] = useState("");
  const [svcWarrantyExpires, setSvcWarrantyExpires] = useState("");
  const [savingService, setSavingService] = useState(false);

  // Planner
  const [planTitle, setPlanTitle] = useState("");
  const [planCategory, setPlanCategory] = useState("AC_APPLIANCE");
  const [planDate, setPlanDate] = useState("");
  const [planNote, setPlanNote] = useState("");
  const [savingPlan, setSavingPlan] = useState(false);

  // Smart recommendations dismissed state
  const [dismissedRecs, setDismissedRecs] = useState<Set<string>>(new Set());

  // Book a Service (Prototype Flow)
  const [bookServiceId, setBookServiceId] = useState(FEATURED_PROTOTYPE_SERVICES[0].id);
  const [bookDate, setBookDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [bookSlot, setBookSlot] = useState("10:00 AM - 11:00 AM");
  const [bookAddress, setBookAddress] = useState("Flat 402, Indiranagar 2BHK");
  const [bookingStep, setBookingStep] = useState<"select" | "summary" | "confirmed">("select");

  // Post-Service Issue & Recovery Tracker (Demo Workflow)
  const [issueTargetRecord, setIssueTargetRecord] = useState<any>(null);
  const [issueType, setIssueType] = useState("Recurring Fault / Leak");
  const [issueDetails, setIssueDetails] = useState("");
  const [submittingIssue, setSubmittingIssue] = useState(false);

  async function handleSubmitRecoveryIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!issueTargetRecord || !issueDetails.trim()) return;
    setSubmittingIssue(true);
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/checklists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `[RECOVERY: REPORTED] ${issueTargetRecord.title} — ${issueType}: ${issueDetails.trim()}`,
          category: issueTargetRecord.category ?? "OTHER_OR_UNSPECIFIED",
          checklistType: "POST_SERVICE_RECOVERY",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to log recovery issue");
      }
      const created = await res.json();
      if (created?.item) {
        setChecklistItems((prev) => [created.item, ...prev]);
      }
      setStatusMessage(
        "Recovery case logged in household tracker (Demo workflow — not synced to live Urban Company CRM)."
      );
      setIssueTargetRecord(null);
      setIssueDetails("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not submit recovery issue"
      );
    } finally {
      setSubmittingIssue(false);
    }
  }

  // AI Companion
  const [question, setQuestion] = useState("");
  const [askingAi, setAskingAi] = useState(false);
  const [latestAnswer, setLatestAnswer] = useState<any>(null);

  const applyDashboard = useCallback((dashboard: any) => {
    setProfile(dashboard?.profile ?? null);
    if (dashboard?.profile?.city) {
      setSelectedCity(dashboard.profile.city);
    }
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
      setActiveTab("home");
      setStatusMessage(
        mode === "demo"
          ? "Loaded Demo Household (synthetic sample records only)."
          : "Private household workspace created."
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
        setStatusMessage("Service saved & grounded care checklists added.");
      }
      setEditingRecordId(null);
      setShowServiceForm(false);
      setSvcTitle("");
      setSvcProvider("");
      setSvcDescription("");
      setSvcNotes("");
      setSvcWarrantyTerms("");
      setSvcWarrantyExpires("");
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
    setSvcWarrantyTerms(rec.warrantyTerms ?? "");
    setSvcWarrantyExpires(
      rec.warrantyExpiresAt ? String(rec.warrantyExpiresAt).slice(0, 10) : ""
    );
    setShowServiceForm(true);
    setActiveTab("my_home");
  }

  async function handleDeleteRecord(id: string) {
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
      setStatusMessage("Service record removed.");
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
    if (!res.ok) {
      setChecklistItems((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, isCompleted: !isCompleted } : c
        )
      );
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
        setStatusMessage("Added customer-controlled reminder.");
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
      setStatusMessage(`Saved ${userRating}/5 rating.`);
    }
  }

  // Smart Recommendations derived transparently from saved serviceRecords
  const smartRecommendations = useMemo(() => {
    const recs: Array<{
      id: string;
      title: string;
      reason: string;
      category: string;
    }> = [];
    for (const r of serviceRecords.slice(0, 3)) {
      recs.push({
        id: `rec-${r.id}`,
        title: `Post-Service Check: ${r.title}`,
        reason: `Shown because you saved "${r.title}" on ${String(r.serviceDate).slice(0, 10)}.`,
        category: r.category,
      });
    }
    return recs.filter((r) => !dismissedRecs.has(r.id));
  }, [serviceRecords, dismissedRecs]);

  const filteredRecords = useMemo(() => {
    const q = homeSearch.trim().toLowerCase();
    if (!q) return serviceRecords;
    return serviceRecords.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [serviceRecords, homeSearch]);

  const selectedBookService =
    FEATURED_PROTOTYPE_SERVICES.find((s) => s.id === bookServiceId) ??
    FEATURED_PROTOTYPE_SERVICES[0];

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 py-3 sm:py-8 px-2 sm:px-6 overflow-x-hidden">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Desktop Context Panel */}
        <aside className="lg:col-span-5 min-w-0 space-y-4 order-2 lg:order-1">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Interactive Mobile Prototype
              </span>
              <Link
                href="/"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                ← Back to Discovery Engine
              </Link>
            </div>

            <h1 className="text-xl font-bold text-slate-900">
              Home Care &amp; Recovery Companion
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Demonstrates how Urban Company can extend beyond one-off bookings into a{" "}
              <strong>customer-controlled household care companion</strong>: preserving service memory, grounded recovery checklists, and transparent reminders.
            </p>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
              <div className="font-semibold">
                Prototype vs. Live Integration Boundary
              </div>
              <p>
                Independent educational prototype (not an official Urban Company app). Service discovery and booking confirmation in the <strong>Book</strong> tab are simulated UI flows—no live payment, provider dispatch, or Urban Company API is connected.
              </p>
            </div>

            <div className="text-xs text-slate-600 space-y-1.5">
              <div className="font-semibold text-slate-800">
                What Is Persisted in PostgreSQL:
              </div>
              <ul className="list-disc pl-4 space-y-1">
                <li>Household profile isolated via HTTP-only session cookie</li>
                <li>Customer-entered service records &amp; asset notes</li>
                <li>Grounded post-service checklists &amp; completion state</li>
                <li>Customer-chosen Next-Need reminders &amp; AI ratings</li>
              </ul>
            </div>
          </div>
        </aside>

        {/* Mobile Device Frame */}
        <section className="lg:col-span-7 min-w-0 flex justify-center order-1 lg:order-2">
          <div className="w-full max-w-[430px] min-w-0 bg-white rounded-2xl sm:rounded-[2.25rem] border border-slate-300 sm:border-[6px] sm:border-neutral-900 shadow-2xl overflow-hidden flex flex-col min-h-[680px] sm:min-h-[760px] max-h-[860px]">
            {/* Phone Status / Brand Bar */}
            <div className="bg-neutral-950 text-white px-5 pt-3.5 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-white text-neutral-950 flex items-center justify-center text-[11px] font-extrabold">
                    UC
                  </div>
                  <span className="text-xs font-semibold tracking-tight">
                    Home Care Companion
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {profile?.isDemo && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-neutral-950">
                      DEMO DATA
                    </span>
                  )}
                  {authenticated && (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="text-[11px] text-neutral-300 hover:text-white underline"
                    >
                      Switch
                    </button>
                  )}
                </div>
              </div>

              {authenticated && (
                <div className="mt-2.5 flex items-center justify-between text-xs text-neutral-300">
                  <div className="flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="bg-transparent text-white font-medium focus:outline-none truncate"
                    >
                      <option value="Bengaluru • Indiranagar" className="text-slate-900">
                        Bengaluru • Indiranagar
                      </option>
                      <option value="Mumbai • Bandra West" className="text-slate-900">
                        Mumbai • Bandra West
                      </option>
                      <option value="Delhi NCR • Gurugram" className="text-slate-900">
                        Delhi NCR • Gurugram
                      </option>
                    </select>
                  </div>
                  <span className="text-[11px] text-neutral-400">
                    {profile?.displayName}
                  </span>
                </div>
              )}
            </div>

            {/* Alerts */}
            {(statusMessage || errorMessage) && (
              <div className="px-4 pt-3">
                {statusMessage && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
                    <span>{statusMessage}</span>
                    <button type="button" onClick={() => setStatusMessage(null)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {errorMessage && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center justify-between">
                    <span>{errorMessage}</span>
                    <button type="button" onClick={() => setErrorMessage(null)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Scrollable Phone Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-slate-50">
              {loading ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-24 bg-slate-200 rounded-2xl" />
                  <div className="h-20 bg-slate-200 rounded-2xl" />
                  <div className="h-36 bg-slate-200 rounded-2xl" />
                </div>
              ) : !authenticated ? (
                /* ONBOARDING INSIDE PHONE */
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="text-xs font-semibold text-indigo-600 uppercase">
                      Quick Demo
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      Explore with Synthetic Household Data
                    </h2>
                    <p className="text-xs text-slate-600">
                      Try the full app with pre-loaded AC, cleaning, and RO records marked as synthetic demo data.
                    </p>
                    <button
                      type="button"
                      disabled={onboardingBusy !== null}
                      onClick={() => handleOnboard("demo")}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-50"
                    >
                      {onboardingBusy === "demo"
                        ? "Loading Demo..."
                        : "Load Demo Household (Synthetic Data)"}
                    </button>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div className="text-xs font-semibold text-emerald-700 uppercase">
                      Private Workspace
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      Create Your Private Household
                    </h2>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Household nickname (e.g., My 2BHK)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City (optional)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                      />
                      <input
                        type="text"
                        value={homeSize}
                        onChange={(e) => setHomeSize(e.target.value)}
                        placeholder="Home size"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                      />
                    </div>
                    <label className="flex items-start gap-2 text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <input
                        type="checkbox"
                        checked={aiConsentAccepted}
                        onChange={(e) => setAiConsentAccepted(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I understand records stay isolated to my session, AI separates saved facts from suggestions, and no medical/fault diagnosis is provided.
                      </span>
                    </label>
                    <button
                      type="button"
                      disabled={onboardingBusy !== null}
                      onClick={() => handleOnboard("create")}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {onboardingBusy === "create"
                        ? "Creating..."
                        : "Create Private Household"}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* TAB 1: HOME */}
                  {activeTab === "home" && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          Hi, {profile?.displayName}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {serviceRecords.length} saved assets &amp; services •{" "}
                          {checklistItems.filter((c) => !c.isCompleted).length} open care steps
                        </p>
                      </div>

                      {/* Search */}
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={homeSearch}
                          onChange={(e) => setHomeSearch(e.target.value)}
                          placeholder="Search saved services or appliances..."
                          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                      </div>

                      {/* Category Grid */}
                      <div className="grid grid-cols-3 gap-2">
                        {CATEGORY_OPTIONS.map((cat) => (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => {
                              setSvcCategory(cat.value);
                              setShowServiceForm(true);
                              setActiveTab("my_home");
                            }}
                            className="bg-white p-2.5 rounded-xl border border-slate-200 text-center hover:border-indigo-300 transition-colors"
                          >
                            <div className="text-lg">{cat.icon}</div>
                            <div className="text-[11px] font-medium text-slate-800 mt-1 truncate">
                              {cat.label}
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Featured Prototype Services */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                            Featured Home Services
                          </h3>
                          <button
                            type="button"
                            onClick={() => setActiveTab("book")}
                            className="text-xs font-semibold text-indigo-600"
                          >
                            Book →
                          </button>
                        </div>
                        <div className="space-y-2">
                          {FEATURED_PROTOTYPE_SERVICES.map((svc) => (
                            <div
                              key={svc.id}
                              className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <div>
                                <div className="text-xs font-semibold text-slate-900">
                                  {svc.title}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {svc.duration} • {svc.note}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setBookServiceId(svc.id);
                                  setBookingStep("select");
                                  setActiveTab("book");
                                }}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-neutral-950 text-white"
                              >
                                Select
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Smart Recommendations */}
                      {smartRecommendations.length > 0 && (
                        <div className="space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                            Smart Care Recommendations
                          </h3>
                          {smartRecommendations.map((rec) => (
                            <div
                              key={rec.id}
                              className="bg-indigo-50 border border-indigo-200 p-3 rounded-xl space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-indigo-950">
                                  {rec.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDismissedRecs((prev) =>
                                      new Set(prev).add(rec.id)
                                    )
                                  }
                                  className="text-[11px] text-indigo-700 hover:underline"
                                >
                                  Dismiss
                                </button>
                              </div>
                              <p className="text-[11px] text-indigo-900">
                                {rec.reason}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Recent Service History */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                            Recent Service History
                          </h3>
                          <button
                            type="button"
                            onClick={() => setActiveTab("my_home")}
                            className="text-xs font-semibold text-indigo-600"
                          >
                            View All
                          </button>
                        </div>
                        {filteredRecords.length === 0 ? (
                          <div className="bg-white p-4 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2">
                            <p>No saved services yet.</p>
                            <button
                              type="button"
                              onClick={() => {
                                setShowServiceForm(true);
                                setActiveTab("my_home");
                              }}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                            >
                              + Log First Service
                            </button>
                          </div>
                        ) : (
                          filteredRecords.slice(0, 3).map((rec) => (
                            <button
                              key={rec.id}
                              type="button"
                              onClick={() => startEditRecord(rec)}
                              className="w-full text-left bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between"
                            >
                              <div>
                                <div className="text-xs font-semibold text-slate-900">
                                  {rec.title}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {String(rec.serviceDate).slice(0, 10)} •{" "}
                                  {rec.contentOrigin}
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-slate-400" />
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: MY HOME & HISTORY */}
                  {activeTab === "my_home" && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            My Home &amp; Service History
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            Customer-entered assets, warranties &amp; visit notes
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRecordId(null);
                            setShowServiceForm((v) => !v);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>

                      {showServiceForm && (
                        <form
                          onSubmit={handleSaveServiceRecord}
                          className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5"
                        >
                          <div className="text-xs font-bold text-slate-900">
                            {editingRecordId
                              ? "Edit Service Record"
                              : "Log Service or Home Asset"}
                          </div>
                          <select
                            value={svcCategory}
                            onChange={(e) => setSvcCategory(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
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
                            value={svcTitle}
                            onChange={(e) => setSvcTitle(e.target.value)}
                            placeholder="Service / Asset Title *"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="date"
                              required
                              value={svcDate}
                              onChange={(e) => setSvcDate(e.target.value)}
                              className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                            />
                            <input
                              type="text"
                              value={svcProvider}
                              onChange={(e) => setSvcProvider(e.target.value)}
                              placeholder="Brand / Provider"
                              className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                            />
                          </div>
                          <textarea
                            required
                            rows={2}
                            value={svcDescription}
                            onChange={(e) => setSvcDescription(e.target.value)}
                            placeholder="What was done *"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                          />
                          <input
                            type="text"
                            value={svcNotes}
                            onChange={(e) => setSvcNotes(e.target.value)}
                            placeholder="Personal notes (optional)"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={svcWarrantyTerms}
                              onChange={(e) =>
                                setSvcWarrantyTerms(e.target.value)
                              }
                              placeholder="Warranty note"
                              className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                            />
                            <input
                              type="date"
                              value={svcWarrantyExpires}
                              onChange={(e) =>
                                setSvcWarrantyExpires(e.target.value)
                              }
                              className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={savingService}
                              className="flex-1 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
                            >
                              {savingService ? "Saving..." : "Save Record"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowServiceForm(false)}
                              className="px-3 py-2 rounded-xl text-xs bg-slate-100 text-slate-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="space-y-2.5">
                        {serviceRecords.map((rec) => (
                          <div
                            key={rec.id}
                            className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                  {rec.contentOrigin}
                                </span>
                                <h3 className="text-xs font-bold text-slate-900 mt-1">
                                  {rec.title}
                                </h3>
                                <div className="text-[11px] text-slate-500">
                                  {String(rec.serviceDate).slice(0, 10)} •{" "}
                                  {rec.category.replace(/_/g, " ")}
                                </div>
                              </div>
                              <div className="flex gap-2 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIssueTargetRecord(rec);
                                    setIssueDetails("");
                                  }}
                                  className="text-amber-700 font-semibold"
                                >
                                  Report Issue
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditRecord(rec)}
                                  className="text-indigo-600 font-semibold"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRecord(rec.id)}
                                  className="text-red-600 font-semibold"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-slate-700">
                              {rec.description}
                            </p>
                            {rec.warrantyTerms && (
                              <div className="text-[11px] bg-amber-50 text-amber-900 p-2 rounded-lg">
                                Warranty Note: {rec.warrantyTerms}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {issueTargetRecord && (
                        <form
                          onSubmit={handleSubmitRecoveryIssue}
                          className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="text-xs font-bold text-slate-900">
                                Post-Service Issue &amp; Warranty Recovery
                              </h3>
                              <p className="text-[11px] text-amber-900">
                                Service: {issueTargetRecord.title} (Demo workflow — not connected to live UC CRM)
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIssueTargetRecord(null)}
                              aria-label="Close issue form"
                              className="text-slate-500 hover:text-slate-800"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <select
                            value={issueType}
                            onChange={(e) => setIssueType(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-amber-300 rounded-xl bg-white"
                          >
                            <option value="Recurring Fault / Leak">Recurring Fault / Leak</option>
                            <option value="Incomplete Work">Incomplete Work</option>
                            <option value="Pricing / Add-on Dispute">Pricing / Add-on Dispute</option>
                            <option value="Conduct / Cleanup">Conduct / Cleanup</option>
                          </select>
                          <textarea
                            required
                            rows={2}
                            value={issueDetails}
                            onChange={(e) => setIssueDetails(e.target.value)}
                            placeholder="Describe what went wrong after the visit..."
                            className="w-full px-3 py-2 text-xs border border-amber-300 rounded-xl bg-white"
                          />
                          <button
                            type="submit"
                            disabled={submittingIssue}
                            className="w-full py-2 rounded-xl text-xs font-semibold bg-neutral-950 text-white disabled:opacity-50"
                          >
                            {submittingIssue ? "Logging Recovery Case..." : "Log Warranty / Recovery Case"}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* TAB 3: PLANNER */}
                  {activeTab === "planner" && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          Home Care Planner
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          Customer-chosen reminders &amp; seasonal upkeep. No auto-inferred bookings.
                        </p>
                      </div>

                      <form
                        onSubmit={handleCreatePlan}
                        className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5"
                      >
                        <select
                          value={planCategory}
                          onChange={(e) => setPlanCategory(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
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
                          value={planTitle}
                          onChange={(e) => setPlanTitle(e.target.value)}
                          placeholder="Reminder title (e.g., Pre-summer AC rinse)"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                        />
                        <input
                          type="date"
                          required
                          value={planDate}
                          onChange={(e) => setPlanDate(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                        />
                        <input
                          type="text"
                          value={planNote}
                          onChange={(e) => setPlanNote(e.target.value)}
                          placeholder="Personal note (optional)"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                        />
                        <button
                          type="submit"
                          disabled={savingPlan}
                          className="w-full py-2 rounded-xl text-xs font-semibold bg-neutral-950 text-white"
                        >
                          {savingPlan ? "Saving..." : "Save Reminder"}
                        </button>
                      </form>

                      <div className="space-y-2">
                        {nextNeeds.map((plan) => (
                          <div
                            key={plan.id}
                            className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                {plan.status}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {String(plan.plannedDate).slice(0, 10)}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-slate-900">
                              {plan.title}
                            </div>
                            <div className="flex gap-2 text-[11px]">
                              {plan.status === "PLANNED" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePlanStatus(plan.id, "COMPLETED")
                                    }
                                    className="px-2 py-1 rounded bg-emerald-50 text-emerald-800"
                                  >
                                    Complete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePlanStatus(plan.id, "DISMISSED")
                                    }
                                    className="px-2 py-1 rounded bg-slate-100 text-slate-700"
                                  >
                                    Dismiss
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeletePlan(plan.id)}
                                className="px-2 py-1 rounded bg-red-50 text-red-700"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: BOOK A SERVICE (PROTOTYPE FLOW) */}
                  {activeTab === "book" && (
                    <div className="space-y-4">
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                        <strong>Prototype Booking Flow:</strong> Simulates Urban Company scheduling UI. No live payment, booking API, or technician dispatch is connected.
                      </div>

                      {bookingStep === "select" && (
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                          <h2 className="text-sm font-bold text-slate-900">
                            Schedule a Home Service (Prototype)
                          </h2>
                          <div className="space-y-2">
                            {FEATURED_PROTOTYPE_SERVICES.map((svc) => (
                              <label
                                key={svc.id}
                                className={`block p-3 rounded-xl border cursor-pointer ${
                                  bookServiceId === svc.id
                                    ? "border-indigo-600 bg-indigo-50/50"
                                    : "border-slate-200"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="bookSvc"
                                  checked={bookServiceId === svc.id}
                                  onChange={() => setBookServiceId(svc.id)}
                                  className="mr-2"
                                />
                                <span className="text-xs font-semibold text-slate-900">
                                  {svc.title}
                                </span>
                                <div className="text-[11px] text-slate-500 ml-5">
                                  {svc.duration} • {svc.note}
                                </div>
                              </label>
                            ))}
                          </div>
                          <input
                            type="date"
                            value={bookDate}
                            onChange={(e) => setBookDate(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                          />
                          <select
                            value={bookSlot}
                            onChange={(e) => setBookSlot(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                          >
                            <option>10:00 AM - 11:00 AM</option>
                            <option>02:00 PM - 03:00 PM</option>
                            <option>05:00 PM - 06:00 PM</option>
                          </select>
                          <input
                            type="text"
                            value={bookAddress}
                            onChange={(e) => setBookAddress(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                          />
                          <button
                            type="button"
                            onClick={() => setBookingStep("summary")}
                            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-neutral-950 text-white"
                          >
                            Review Booking Summary
                          </button>
                        </div>
                      )}

                      {bookingStep === "summary" && (
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                          <h2 className="text-sm font-bold text-slate-900">
                            Booking Summary (Simulation)
                          </h2>
                          <div className="text-xs space-y-1.5 bg-slate-50 p-3 rounded-xl">
                            <div><strong>Service:</strong> {selectedBookService.title}</div>
                            <div><strong>Date &amp; Slot:</strong> {bookDate} • {bookSlot}</div>
                            <div><strong>Address:</strong> {bookAddress}</div>
                            <div><strong>City:</strong> {selectedCity}</div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setBookingStep("select")}
                              className="px-3 py-2 rounded-xl text-xs bg-slate-100 text-slate-700"
                            >
                              Back
                            </button>
                            <button
                              type="button"
                              onClick={() => setBookingStep("confirmed")}
                              className="flex-1 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
                            >
                              Confirm Prototype Request
                            </button>
                          </div>
                        </div>
                      )}

                      {bookingStep === "confirmed" && (
                        <div className="bg-white p-5 rounded-2xl border border-emerald-200 text-center space-y-3">
                          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                          <div className="text-sm font-bold text-slate-900">
                            Prototype Request Recorded
                          </div>
                          <p className="text-xs text-slate-600">
                            Simulated confirmation for <strong>{selectedBookService.title}</strong> on {bookDate} ({bookSlot}). No live Urban Company dispatch or payment occurred.
                          </p>
                          <button
                            type="button"
                            onClick={() => setBookingStep("select")}
                            className="px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-950 text-white"
                          >
                            Done
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 5: CARE CHECKLISTS & AI COMPANION */}
                  {activeTab === "care_ai" && (
                    <div className="space-y-4">
                      <form
                        onSubmit={handleAskCompanion}
                        className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          Ask Home Care AI Companion
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Answers from your saved history, separates facts from suggestions, and escalates safety hazards.
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={question}
                            onChange={(e) => setQuestion(e.target.value)}
                            placeholder="Ask about your saved services..."
                            className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl"
                          />
                          <button
                            type="submit"
                            disabled={askingAi}
                            className="px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
                          >
                            {askingAi ? "..." : "Ask"}
                          </button>
                        </div>
                      </form>

                      {latestAnswer && (
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                latestAnswer.safetyEscalated
                                  ? "bg-red-100 text-red-900"
                                  : latestAnswer.insufficientInfo
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-indigo-100 text-indigo-800"
                              }`}
                            >
                              {latestAnswer.safetyEscalated && (
                                <ShieldAlert className="w-3 h-3 inline mr-1" />
                              )}
                              {latestAnswer.answerClassification}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {latestAnswer.generationSource}
                            </span>
                          </div>
                          <p className="text-xs text-slate-800 leading-relaxed">
                            {latestAnswer.answerText}
                          </p>
                          {latestAnswer.savedFacts?.length > 0 && (
                            <div className="text-[11px] bg-emerald-50 text-emerald-950 p-2 rounded-lg">
                              <strong>Saved Fact:</strong>{" "}
                              {latestAnswer.savedFacts[0].title} (
                              {latestAnswer.savedFacts[0].serviceDate})
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-slate-500">
                              Rate answer:
                            </span>
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() =>
                                    handleRateInteraction(
                                      latestAnswer.interactionId,
                                      r
                                    )
                                  }
                                  className="px-1.5 py-0.5 text-[11px] rounded border border-slate-200 hover:bg-slate-50"
                                >
                                  {r}
                                  <Star className="w-2.5 h-2.5 inline ml-0.5" />
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Care Checklists */}
                      <div className="space-y-2">
                        <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                          Post-Service Care Checklists ({checklistItems.length})
                        </div>
                        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                          Warranty eligibility depends strictly on your actual provider or manufacturer terms.
                        </div>
                        {checklistItems.map((item) => (
                          <div
                            key={item.id}
                            className="bg-white p-3 rounded-xl border border-slate-200 flex items-start gap-2.5"
                          >
                            <input
                              type="checkbox"
                              checked={item.isCompleted}
                              onChange={(e) =>
                                handleToggleChecklist(item.id, e.target.checked)
                              }
                              className="mt-0.5"
                            />
                            <div className="flex-1">
                              <div
                                className={`text-xs font-semibold ${
                                  item.isCompleted
                                    ? "line-through text-slate-400"
                                    : "text-slate-900"
                                }`}
                              >
                                {item.title}
                              </div>
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                {item.guidanceText}
                              </p>
                              <div className="text-[10px] text-slate-400 mt-1">
                                {item.contentOrigin} • {item.sourceCitation}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Bottom Mobile Tab Navigation */}
            {authenticated && (
              <nav className="bg-white border-t border-slate-200 px-2 py-2 grid grid-cols-5 gap-1">
                {(
                  [
                    { id: "home", label: "Home", icon: Home },
                    { id: "my_home", label: "My Home", icon: Wrench },
                    { id: "planner", label: "Planner", icon: CalendarClock },
                    { id: "book", label: "Book", icon: ShoppingBag },
                    { id: "care_ai", label: "Care AI", icon: Sparkles },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                        active
                          ? "text-indigo-600 bg-indigo-50"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-0.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
