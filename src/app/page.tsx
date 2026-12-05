"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  WorkspaceShell,
  type WorkspaceSection,
} from "@/components/discovery/WorkspaceShell";
import { OverviewSection } from "@/components/discovery/OverviewSection";
import { ResearchCoverageSection } from "@/components/discovery/ResearchCoverageSection";
import { EvidenceCollectionSection } from "@/components/discovery/EvidenceCollectionSection";
import { EvidenceLibrarySection } from "@/components/discovery/EvidenceLibrarySection";
import { ClassificationReviewSection } from "@/components/discovery/ClassificationReviewSection";
import { ThemesInsightsSection } from "@/components/discovery/ThemesInsightsSection";
import { CustomerJourneySection } from "@/components/discovery/CustomerJourneySection";
import { OpportunitiesSection } from "@/components/discovery/OpportunitiesSection";
import { ExperimentsSection } from "@/components/discovery/ExperimentsSection";
import { ProductConceptSection } from "@/components/discovery/ProductConceptSection";
import { EvaluationQualitySection } from "@/components/discovery/EvaluationQualitySection";
import { ResearchCopilotSection } from "@/components/discovery/ResearchCopilotSection";

export default function UrbanCompanyDiscoveryPage() {
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>("overview");
  const [readOnlyMode, setReadOnlyMode] = useState(true);
  const [qc, setQc] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  const [themes, setThemes] = useState<any[] | null>(null);
  const [questions, setQuestions] = useState<any[] | null>(null);
  const [insights, setInsights] = useState<any[] | null>(null);
  const [themesLoading, setThemesLoading] = useState(false);

  const [opportunities, setOpportunities] = useState<any[] | null>(null);
  const [oppsLoading, setOppsLoading] = useState(false);

  const [experiments, setExperiments] = useState<any[] | null>(null);
  const [expLoading, setExpLoading] = useState(false);

  const [evaluation, setEvaluation] = useState<any>(null);
  const [evalLoading, setEvalLoading] = useState(false);

  const [journey, setJourney] = useState<any>(null);
  const [journeyLoading, setJourneyLoading] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const [healthRes, qcRes, analyticsRes] = await Promise.allSettled([
        fetch("/api/health").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/audit/qc").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/analytics").then((r) => (r.ok ? r.json() : null)),
      ]);
      if (healthRes.status === "fulfilled" && healthRes.value) {
        setReadOnlyMode(Boolean(healthRes.value.readOnlyPublicMode ?? true));
      }
      if (qcRes.status === "fulfilled" && qcRes.value) {
        setQc(qcRes.value.summary ?? null);
      }
      if (analyticsRes.status === "fulfilled" && analyticsRes.value) {
        setAnalytics(analyticsRes.value.analytics ?? null);
      } else {
        setErrorMessage("Failed to load workspace analytics.");
      }
    } catch {
      setErrorMessage("Failed to load workspace overview metrics.");
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const loadThemes = useCallback(() => {
    setThemesLoading(true);
    Promise.all([
      fetch("/api/themes").then((r) => r.json()),
      fetch("/api/questions").then((r) => r.json()),
      fetch("/api/insights").then((r) => r.json()),
    ])
      .then(([t, q, i]) => {
        setThemes(t.themes ?? []);
        setQuestions(q.questions ?? []);
        setInsights(i.insights ?? []);
      })
      .catch(() => setErrorMessage("Failed to load themes and insights."))
      .finally(() => setThemesLoading(false));
  }, []);

  const loadExperiments = useCallback(() => {
    setExpLoading(true);
    fetch("/api/experiments")
      .then((r) => r.json())
      .then((data) => setExperiments(data.experiments ?? []))
      .catch(() => setErrorMessage("Failed to load experiments."))
      .finally(() => setExpLoading(false));
  }, []);

  // Lazy-load section data only when visited
  useEffect(() => {
    if (activeSection === "themes" && themes === null && !themesLoading) {
      loadThemes();
    }
    if (
      activeSection === "opportunities" &&
      opportunities === null &&
      !oppsLoading
    ) {
      setOppsLoading(true);
      fetch("/api/opportunities")
        .then((r) => r.json())
        .then((data) => setOpportunities(data.opportunities ?? []))
        .catch(() => setErrorMessage("Failed to load product opportunities."))
        .finally(() => setOppsLoading(false));
    }
    if (activeSection === "experiments" && experiments === null && !expLoading) {
      loadExperiments();
    }
    if (activeSection === "journey" && journey === null && !journeyLoading) {
      setJourneyLoading(true);
      fetch("/api/journey")
        .then((r) => r.json())
        .then((data) => setJourney(data.journey ?? null))
        .catch(() => setErrorMessage("Failed to load customer journey data."))
        .finally(() => setJourneyLoading(false));
    }
    if (activeSection === "evaluation" && evaluation === null && !evalLoading) {
      setEvalLoading(true);
      fetch("/api/evaluation")
        .then((r) => r.json())
        .then((data) => setEvaluation(data))
        .catch(() => setErrorMessage("Failed to load evaluation data."))
        .finally(() => setEvalLoading(false));
    }
  }, [
    activeSection,
    themes,
    themesLoading,
    loadThemes,
    opportunities,
    oppsLoading,
    experiments,
    expLoading,
    loadExperiments,
    journey,
    journeyLoading,
    evaluation,
    evalLoading,
  ]);

  async function handleAction(
    fn: () => Promise<Response>,
    successMsg: string
  ): Promise<boolean> {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fn();
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Action failed");
        return false;
      }
      setStatusMessage(successMsg);
      await loadOverview();
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Request failed");
      return false;
    }
  }

  return (
    <WorkspaceShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      readOnlyMode={readOnlyMode}
      badges={{
        library: analytics?.funnel?.uniqueSourceRecords ?? qc?.totalRecords,
        ai_classification: analytics?.funnel?.classifiedCount,
        review: analytics?.funnel?.pendingReviewCount,
        themes: analytics?.funnel?.themesCount ?? themes?.length,
        opportunities: analytics?.funnel?.opportunitiesCount ?? opportunities?.length,
        experiments: analytics?.funnel?.experimentsCount ?? experiments?.length,
      }}
    >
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

      {activeSection === "overview" && (
        <OverviewSection
          qc={qc}
          analytics={analytics}
          loading={overviewLoading}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === "coverage" && (
        <ResearchCoverageSection
          analytics={analytics}
          qc={qc}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === "collection" && (
        <EvidenceCollectionSection
          analytics={analytics}
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
        />
      )}

      {activeSection === "library" && (
        <EvidenceLibrarySection
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
        />
      )}

      {activeSection === "ai_classification" && (
        <ClassificationReviewSection
          mode="ai"
          readOnlyMode={readOnlyMode}
          analytics={analytics}
          onAction={handleAction}
        />
      )}

      {activeSection === "review" && (
        <ClassificationReviewSection
          mode="review"
          readOnlyMode={readOnlyMode}
          analytics={analytics}
          onAction={handleAction}
        />
      )}

      {activeSection === "journey" && (
        <CustomerJourneySection journey={journey} loading={journeyLoading} />
      )}

      {activeSection === "themes" && (
        <ThemesInsightsSection
          themes={themes ?? []}
          questions={questions ?? []}
          insights={insights ?? []}
          loading={themesLoading}
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
          onRefreshThemes={loadThemes}
        />
      )}

      {activeSection === "opportunities" && (
        <OpportunitiesSection
          opportunities={opportunities ?? []}
          loading={oppsLoading}
        />
      )}

      {activeSection === "experiments" && (
        <ExperimentsSection
          experiments={experiments ?? []}
          loading={expLoading}
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
          onRefresh={loadExperiments}
        />
      )}

      {activeSection === "product_concept" && <ProductConceptSection />}

      {activeSection === "evaluation" && (
        <EvaluationQualitySection
          qc={qc}
          analytics={analytics}
          evaluation={evaluation}
          loading={evalLoading}
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
          onRefresh={() => setEvaluation(null)}
        />
      )}

      {activeSection === "copilot" && <ResearchCopilotSection />}
    </WorkspaceShell>
  );
}
