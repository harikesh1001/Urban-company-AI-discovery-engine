"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Sparkles, ShieldCheck, CheckCircle2 } from "lucide-react";
import { CompanionShell } from "@/components/companion/CompanionShell";
import { HomeDashboard } from "@/components/companion/HomeDashboard";
import { MyServicesView } from "@/components/companion/MyServicesView";
import { CareRecoveryView } from "@/components/companion/CareRecoveryView";
import { AICompanionView } from "@/components/companion/AICompanionView";
import {
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  type CompanionDestination,
} from "@/components/companion/types";

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 45_000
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

  const [activeDestination, setActiveDestination] =
    useState<CompanionDestination>("home");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Onboarding
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [homeSize, setHomeSize] = useState("");
  const [householdType, setHouseholdType] = useState("");
  const [aiConsentAccepted, setAiConsentAccepted] = useState(false);
  const [onboardingBusy, setOnboardingBusy] = useState<"create" | "demo" | null>(
    null
  );

  // Modal & cross-tab selection
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);
  const [issueTargetServiceId, setIssueTargetServiceId] = useState<string | null>(
    null
  );

  const applyDashboard = useCallback((dashboard: any) => {
    setProfile(dashboard?.profile ?? null);
    setServiceRecords(dashboard?.serviceRecords ?? []);
    setChecklistItems(dashboard?.checklistItems ?? []);
    setNextNeeds(dashboard?.nextNeeds ?? []);
    setInteractions(dashboard?.interactions ?? []);
  }, []);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchWithTimeout("/api/companion/profile");
      if (!res.ok) throw new Error("Failed to load household session.");
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
      if (data.authenticated && data.dashboard) {
        applyDashboard(data.dashboard);
      } else {
        applyDashboard(null);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not connect to server."
      );
    } finally {
      setLoading(false);
    }
  }, [applyDashboard]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  async function handleCreateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (onboardingBusy) return;
    setOnboardingBusy("create");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "create",
          displayName: displayName.trim(),
          city: city.trim(),
          homeSize: homeSize.trim() || undefined,
          householdType: householdType.trim() || undefined,
          aiConsentAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create profile.");
      setAuthenticated(true);
      applyDashboard(data.dashboard);
      setStatusMessage("Household profile created and saved.");
      setActiveDestination("home");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Profile creation failed."
      );
    } finally {
      setOnboardingBusy(null);
    }
  }

  async function handleBootstrapDemo() {
    if (onboardingBusy) return;
    setOnboardingBusy("demo");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "demo" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load demo household.");
      setAuthenticated(true);
      applyDashboard(data.dashboard);
      setStatusMessage(
        "Loaded Demonstration Household (DEMO_DATA). Sample records are kept separate from real customer data."
      );
      setActiveDestination("home");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not load demo household."
      );
    } finally {
      setOnboardingBusy(null);
    }
  }

  async function handleSignOut() {
    try {
      await fetchWithTimeout("/api/companion/profile", {
        method: "DELETE",
      });
    } finally {
      setAuthenticated(false);
      applyDashboard(null);
      setActiveDestination("home");
      setStatusMessage("Signed out of household session.");
    }
  }

  async function handleSaveService(payload: {
    id?: string;
    category: string;
    title: string;
    serviceDate: string;
    providerOrBrand?: string;
    description: string;
    customerNotes?: string;
    warrantyTerms?: string;
    warrantyExpiresAt?: string;
  }): Promise<boolean> {
    setErrorMessage(null);
    try {
      const method = payload.id ? "PATCH" : "POST";
      const res = await fetchWithTimeout("/api/companion/services", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save service record.");
      await loadSession();
      setStatusMessage(
        payload.id ? "Service record updated." : "Service record saved."
      );
      return true;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save service record."
      );
      return false;
    }
  }

  async function handleDeleteService(id: string) {
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout(
        `/api/companion/services?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed to delete service record.");
      await loadSession();
      setStatusMessage("Service record deleted.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not delete service record."
      );
    }
  }

  async function handleToggleChecklist(id: string, isCompleted: boolean) {
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/checklists", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isCompleted }),
      });
      if (!res.ok) throw new Error("Failed to update checklist item.");
      setChecklistItems((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isCompleted } : c))
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update checklist."
      );
    }
  }

  async function handleCreateRecoveryIssue(payload: {
    serviceRecordId: string;
    category: string;
    title: string;
  }): Promise<boolean> {
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/checklists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: payload.title,
          category: payload.category,
          serviceRecordId: payload.serviceRecordId || undefined,
          guidanceText:
            "Customer-logged post-service recovery issue (Prototype tracker — not synced to live Urban Company CRM).",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log recovery issue.");
      if (data?.item) setChecklistItems((prev) => [data.item, ...prev]);
      setStatusMessage(
        "Recovery issue saved (Prototype workflow — not synced to live UC support)."
      );
      setIssueTargetServiceId(null);
      return true;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not log recovery issue."
      );
      return false;
    }
  }

  async function handleUpdateRecoveryItem(
    id: string,
    payload: { title?: string; isCompleted?: boolean }
  ) {
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/checklists", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...payload }),
      });
      if (!res.ok) throw new Error("Failed to update recovery status.");
      setChecklistItems((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...payload } : c))
      );
      setStatusMessage("Recovery status updated.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update recovery item."
      );
    }
  }

  async function handleCreatePlan(payload: {
    category: string;
    title: string;
    plannedDate: string;
    reminderNote?: string;
  }): Promise<boolean> {
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save reminder.");
      if (data?.plan) setNextNeeds((prev) => [...prev, data.plan]);
      setStatusMessage("Care reminder saved.");
      return true;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not save reminder."
      );
      return false;
    }
  }

  async function handleCompletePlan(id: string) {
    setErrorMessage(null);
    try {
      const res = await fetchWithTimeout("/api/companion/planner", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: "COMPLETED" }),
      });
      if (!res.ok) throw new Error("Failed to complete reminder.");
      setNextNeeds((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: "COMPLETED" } : p))
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not update reminder."
      );
    }
  }

  async function handleAskQuestion(question: string) {
    const res = await fetchWithTimeout("/api/companion/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "AI Companion request failed.");
    return data;
  }

  const openIssuesCount = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem)
    .filter((r) => !r.isCompleted).length;

  return (
    <CompanionShell
      activeDestination={activeDestination}
      onNavigate={setActiveDestination}
      authenticated={authenticated}
      profile={profile}
      openIssuesCount={openIssuesCount}
      onResetDemo={handleBootstrapDemo}
      onSignOut={handleSignOut}
      statusMessage={statusMessage}
      errorMessage={errorMessage}
      onClearMessages={() => {
        setStatusMessage(null);
        setErrorMessage(null);
      }}
    >
      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-28 bg-slate-200 rounded-3xl" />
          <div className="h-20 bg-slate-200 rounded-2xl" />
          <div className="h-24 bg-slate-200 rounded-2xl" />
          <div className="h-24 bg-slate-200 rounded-2xl" />
        </div>
      ) : !authenticated ? (
        <div className="space-y-4">
          {/* Mobile Hero Card */}
          <section className="bg-gradient-to-br from-neutral-950 via-neutral-900 to-purple-950 text-white rounded-3xl p-5 shadow-md space-y-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-purple-200 border border-white/15">
              <Sparkles className="w-3 h-3" />
              Urban Company Home Care
            </span>
            <h1 className="text-xl font-bold tracking-tight leading-snug">
              Every home service, warranty, and follow-up in one calm place.
            </h1>
            <div className="space-y-2 text-xs text-slate-200">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Save technician notes, service dates &amp; warranty expiry</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
                <span>Track post-service recovery across 5 clear stages</span>
              </div>
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
                <span>Ask AI Companion grounded strictly in saved records</span>
              </div>
            </div>
            <button
              type="button"
              disabled={onboardingBusy !== null}
              onClick={() => void handleBootstrapDemo()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-semibold bg-white text-neutral-950 hover:bg-slate-100 disabled:opacity-50 shadow-xs"
            >
              <Sparkles className="w-4 h-4 text-purple-700" />
              {onboardingBusy === "demo"
                ? "Loading Demo Household..."
                : "Explore Demo Household (DEMO_DATA)"}
            </button>
          </section>

          {/* Mobile Onboarding Form */}
          <form
            onSubmit={handleCreateProfile}
            className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3.5"
          >
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Create Household Profile
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Private to your session cookie in PostgreSQL (Supabase).
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Household Name *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., Rao Family Home"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                City / Neighbourhood *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Bengaluru • Indiranagar"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Home Size
                </label>
                <input
                  type="text"
                  value={homeSize}
                  onChange={(e) => setHomeSize(e.target.value)}
                  placeholder="2 BHK Apt"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Household Type
                </label>
                <input
                  type="text"
                  value={householdType}
                  onChange={(e) => setHouseholdType(e.target.value)}
                  placeholder="Family"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 pt-1">
              <input
                type="checkbox"
                checked={aiConsentAccepted}
                onChange={(e) => setAiConsentAccepted(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-purple-700"
              />
              <span className="leading-snug">
                Allow the AI Companion to read my saved Service Memory records to answer household questions.
              </span>
            </label>

            <button
              type="submit"
              disabled={onboardingBusy !== null}
              className="w-full py-3 rounded-2xl text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {onboardingBusy === "create"
                ? "Creating Profile..."
                : "Create & Enter Companion"}
            </button>
          </form>
        </div>
      ) : (
        <>
          {activeDestination === "home" && (
            <HomeDashboard
              profile={profile}
              serviceRecords={serviceRecords}
              checklistItems={checklistItems}
              nextNeeds={nextNeeds}
              onNavigate={setActiveDestination}
              onOpenAddService={() => {
                setEditingRecord(null);
                setServiceModalOpen(true);
                setActiveDestination("my_services");
              }}
              onLoadDemo={handleBootstrapDemo}
            />
          )}

          {activeDestination === "my_services" && (
            <MyServicesView
              serviceRecords={serviceRecords}
              onSaveService={handleSaveService}
              onDeleteService={handleDeleteService}
              onReportIssue={(rec) => {
                setIssueTargetServiceId(rec.id);
                setActiveDestination("care_recovery");
              }}
              modalOpen={serviceModalOpen}
              setModalOpen={setServiceModalOpen}
              editingRecord={editingRecord}
              setEditingRecord={setEditingRecord}
            />
          )}

          {activeDestination === "care_recovery" && (
            <CareRecoveryView
              serviceRecords={serviceRecords}
              checklistItems={checklistItems}
              nextNeeds={nextNeeds}
              onToggleChecklist={handleToggleChecklist}
              onCreateRecoveryIssue={handleCreateRecoveryIssue}
              onUpdateRecoveryItem={handleUpdateRecoveryItem}
              onCreatePlan={handleCreatePlan}
              onCompletePlan={handleCompletePlan}
              preselectedServiceId={issueTargetServiceId}
            />
          )}

          {activeDestination === "ai_companion" && (
            <AICompanionView
              interactions={interactions}
              serviceRecords={serviceRecords}
              onAskQuestion={handleAskQuestion}
            />
          )}
        </>
      )}
    </CompanionShell>
  );
}
