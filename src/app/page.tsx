"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  WorkspaceShell,
  type WorkspaceSection,
} from "@/components/discovery/WorkspaceShell";
import { OverviewSection } from "@/components/discovery/OverviewSection";
import { EvidenceCollectionSection } from "@/components/discovery/EvidenceCollectionSection";
import { EvidenceLibrarySection } from "@/components/discovery/EvidenceLibrarySection";
import { ClassificationReviewSection } from "@/components/discovery/ClassificationReviewSection";
import { ThemesInsightsSection } from "@/components/discovery/ThemesInsightsSection";
import { OpportunitiesSection } from "@/components/discovery/OpportunitiesSection";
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

  const [evaluation, setEvaluation] = useState<any>(null);
  const [evalLoading, setEvalLoading] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const [healthRes, qcRes, analyticsRes] = await Promise.all([
        fetch("/api/health").then((r) => r.json()),
        fetch("/api/audit/qc").then((r) => r.json()),
        fetch("/api/analytics").then((r) => r.json()),
      ]);
      setReadOnlyMode(Boolean(healthRes?.readOnlyPublicMode ?? true));
      setQc(qcRes?.summary ?? null);
      setAnalytics(analyticsRes?.analytics ?? null);
    } catch {
      setErrorMessage("Failed to load workspace overview metrics.");
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // Lazy-load section data only when visited
  useEffect(() => {
    if (activeSection === "themes" && themes === null && !themesLoading) {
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
    opportunities,
    oppsLoading,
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
        review: analytics?.distributions?.reviewStatus?.UNREVIEWED,
        themes: themes?.length,
        opportunities: opportunities?.length,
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
          themesCount={themes?.length ?? 0}
          opportunitiesCount={opportunities?.length ?? 0}
          loading={overviewLoading}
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

      {activeSection === "review" && (
        <ClassificationReviewSection
          readOnlyMode={readOnlyMode}
          analytics={analytics}
          onAction={handleAction}
        />
      )}

      {activeSection === "themes" && (
        <ThemesInsightsSection
          themes={themes ?? []}
          questions={questions ?? []}
          insights={insights ?? []}
          loading={themesLoading}
        />
      )}

      {activeSection === "opportunities" && (
        <OpportunitiesSection
          opportunities={opportunities ?? []}
          loading={oppsLoading}
        />
      )}

      {activeSection === "evaluation" && (
        <EvaluationQualitySection
          qc={qc}
          evaluation={evaluation}
          loading={evalLoading}
        />
      )}

      {activeSection === "copilot" && <ResearchCopilotSection />}
    </WorkspaceShell>
  );
}
