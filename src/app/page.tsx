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
  const [overviewProgress, setOverviewProgress] = useState<{
    pct: number;
    stage: string;
  }>({ pct: 0, stage: "Preparing the research data" });
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [themes, setThemes] = useState<any[] | null>(null);
  const [questions, setQuestions] = useState<any[] | null>(null);
  const [insights, setInsights] = useState<any[] | null>(null);
  const [themesSuggest, setThemesSuggest] = useState<any>(null);
  const [themesLoading, setThemesLoading] = useState(false);
  const [themesProgress, setThemesProgress] = useState<{
    pct: number;
    stage: string;
  }>({ pct: 0, stage: "Preparing the research data" });
  const [themesError, setThemesError] = useState<string | null>(null);

  const [opportunities, setOpportunities] = useState<any[] | null>(null);
  const [oppsLoading, setOppsLoading] = useState(false);
  const [oppsError, setOppsError] = useState<string | null>(null);

  const [experiments, setExperiments] = useState<any[] | null>(null);
  const [expLoading, setExpLoading] = useState(false);

  const [evaluation, setEvaluation] = useState<any>(null);
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const [journey, setJourney] = useState<any>(null);
  const [journeyLoading, setJourneyLoading] = useState(false);
  const [journeyError, setJourneyError] = useState<string | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    setOverviewProgress({ pct: 10, stage: "Preparing the research data" });
    let completed = 0;
    const stepStage = (stage: string) => {
      completed += 1;
      const pct = Math.min(95, Math.round((completed / 3) * 100));
      setOverviewProgress((prev) => ({
        pct: Math.max(prev.pct, pct),
        stage,
      }));
    };
    try {
      const [healthRes, qcRes, analyticsRes] = await Promise.allSettled([
        fetch("/api/health")
          .then((r) => (r.ok ? r.json() : null))
          .finally(() => stepStage("Retrieving evidence from the database")),
        fetch("/api/audit/qc")
          .then((r) => (r.ok ? r.json() : null))
          .finally(() => stepStage("Analyzing customer feedback")),
        fetch("/api/analytics")
          .then((r) => (r.ok ? r.json() : null))
          .finally(() => stepStage("Preparing the results")),
      ]);
      if (healthRes.status === "fulfilled" && healthRes.value) {
        setReadOnlyMode(Boolean(healthRes.value.readOnlyPublicMode ?? true));
      }
      if (qcRes.status === "fulfilled" && qcRes.value) {
        setQc(qcRes.value.summary ?? null);
      }
      if (analyticsRes.status === "fulfilled" && analyticsRes.value) {
        setAnalytics(analyticsRes.value.analytics ?? null);
        setOverviewProgress({ pct: 100, stage: "Preparing the results" });
      } else {
        setOverviewError("Failed to load workspace analytics.");
      }
    } catch {
      setOverviewError("Failed to load workspace overview metrics.");
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const loadThemes = useCallback(async (forceRefreshClusters = false) => {
    setThemesLoading(true);
    setThemesError(null);
    setThemesProgress({ pct: 10, stage: "Preparing the research data" });
    let completed = 0;
    const advance = (stage: string) => {
      completed += 1;
      const pct = Math.min(95, Math.round((completed / 4) * 100));
      setThemesProgress((prev) => ({
        pct: Math.max(prev.pct, pct),
        stage,
      }));
    };
    try {
      const suggestUrl = forceRefreshClusters
        ? "/api/themes/suggest?refresh=1"
        : "/api/themes/suggest";
      const [tRes, qRes, iRes, sRes] = await Promise.all([
        fetch("/api/themes")
          .then((r) => {
            if (!r.ok) throw new Error("Failed to load themes");
            return r.json();
          })
          .finally(() => advance("Retrieving evidence from the database")),
        fetch("/api/questions")
          .then((r) => {
            if (!r.ok) throw new Error("Failed to load questions");
            return r.json();
          })
          .finally(() => advance("Analyzing customer feedback")),
        fetch("/api/insights")
          .then((r) => {
            if (!r.ok) throw new Error("Failed to load insights");
            return r.json();
          })
          .finally(() => advance("Generating themes and insights")),
        fetch(suggestUrl)
          .then((r) => {
            if (!r.ok) throw new Error("Failed to synthesize evidence clusters");
            return r.json();
          })
          .finally(() => advance("Preparing the results")),
      ]);
      setThemes(tRes.themes ?? []);
      setQuestions(qRes.questions ?? []);
      setInsights(iRes.insights ?? []);
      setThemesSuggest(sRes);
      setThemesProgress({ pct: 100, stage: "Preparing the results" });
    } catch (err) {
      setThemesError(
        err instanceof Error
          ? err.message
          : "Failed to load themes and insights."
      );
    } finally {
      setThemesLoading(false);
    }
  }, []);

  const loadOpportunities = useCallback(async () => {
    setOppsLoading(true);
    setOppsError(null);
    try {
      const res = await fetch("/api/opportunities");
      if (!res.ok) throw new Error("Failed to load product opportunities.");
      const data = await res.json();
      setOpportunities(data.opportunities ?? []);
    } catch (err) {
      setOppsError(
        err instanceof Error
          ? err.message
          : "Failed to load product opportunities."
      );
    } finally {
      setOppsLoading(false);
    }
  }, []);

  const loadJourney = useCallback(async () => {
    setJourneyLoading(true);
    setJourneyError(null);
    try {
      const res = await fetch("/api/journey");
      if (!res.ok) throw new Error("Failed to load customer journey data.");
      const data = await res.json();
      setJourney(data.journey ?? null);
    } catch (err) {
      setJourneyError(
        err instanceof Error
          ? err.message
          : "Failed to load customer journey data."
      );
    } finally {
      setJourneyLoading(false);
    }
  }, []);

  const loadEvaluation = useCallback(async () => {
    setEvalLoading(true);
    setEvalError(null);
    try {
      const res = await fetch("/api/evaluation");
      if (!res.ok) throw new Error("Failed to load evaluation data.");
      const data = await res.json();
      setEvaluation(data);
    } catch (err) {
      setEvalError(
        err instanceof Error ? err.message : "Failed to load evaluation data."
      );
    } finally {
      setEvalLoading(false);
    }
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
    if (activeSection === "themes" && themes === null && !themesLoading && !themesError) {
      void loadThemes(false);
    }
    if (
      activeSection === "opportunities" &&
      opportunities === null &&
      !oppsLoading &&
      !oppsError
    ) {
      void loadOpportunities();
    }
    if (activeSection === "experiments" && experiments === null && !expLoading) {
      loadExperiments();
    }
    if (activeSection === "journey" && journey === null && !journeyLoading && !journeyError) {
      void loadJourney();
    }
    if (activeSection === "evaluation" && evaluation === null && !evalLoading && !evalError) {
      void loadEvaluation();
    }
  }, [
    activeSection,
    themes,
    themesLoading,
    themesError,
    loadThemes,
    opportunities,
    oppsLoading,
    oppsError,
    loadOpportunities,
    experiments,
    expLoading,
    loadExperiments,
    journey,
    journeyLoading,
    journeyError,
    loadJourney,
    evaluation,
    evalLoading,
    evalError,
    loadEvaluation,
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
        library: analytics?.funnel?.eligibleActiveRecords || undefined,
        ai_classification: analytics?.funnel?.classifiedCount || undefined,
        themes: 8,
        evaluation: 150,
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
          progressPct={overviewProgress.pct}
          stageMessage={overviewProgress.stage}
          error={overviewError}
          onRetry={() => void loadOverview()}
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
        <CustomerJourneySection
          journey={journey}
          loading={journeyLoading}
          error={journeyError}
          onRetry={() => void loadJourney()}
        />
      )}

      {activeSection === "themes" && (
        <ThemesInsightsSection
          themes={themes ?? []}
          questions={questions ?? []}
          insights={insights ?? []}
          initialSuggestedPayload={themesSuggest}
          loading={themesLoading}
          progressPct={themesProgress.pct}
          stageMessage={themesProgress.stage}
          error={themesError}
          onRetry={() => void loadThemes(false)}
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
          onRefreshThemes={() => void loadThemes(true)}
        />
      )}

      {activeSection === "opportunities" && (
        <OpportunitiesSection
          opportunities={opportunities ?? []}
          loading={oppsLoading}
          error={oppsError}
          onRetry={() => void loadOpportunities()}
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
          error={evalError}
          onRetry={() => void loadEvaluation()}
          readOnlyMode={readOnlyMode}
          onAction={handleAction}
          onRefresh={() => setEvaluation(null)}
        />
      )}

      {activeSection === "copilot" && <ResearchCopilotSection />}
    </WorkspaceShell>
  );
}
