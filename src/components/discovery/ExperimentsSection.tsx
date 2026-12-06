"use client";

import React, { useState } from "react";

interface ExperimentsSectionProps {
  experiments: any[];
  loading: boolean;
  readOnlyMode: boolean;
  onAction: (fn: () => Promise<Response>, successMsg: string) => Promise<boolean>;
  onRefresh: () => void;
}

export function ExperimentsSection({
  experiments,
  loading,
  readOnlyMode,
  onAction,
  onRefresh,
}: ExperimentsSectionProps) {
  const [title, setTitle] = useState("");
  const [hypothesis, setHypothesis] = useState("");
  const [customerProblem, setCustomerProblem] = useState("");
  const [targetSegment, setTargetSegment] = useState("Post-service AC & Appliance households");
  const [proposedSolution, setProposedSolution] = useState("");
  const [successMetric, setSuccessMetric] = useState("Task completion & 1-5 AI trust score");
  const [baselineValue, setBaselineValue] = useState("0 external testers");
  const [targetValue, setTargetValue] = useState("3 external testers >= 4/5 trust");
  const [experimentType, setExperimentType] = useState("PROTOTYPE_USABILITY");

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-xl" />
        <div className="h-44 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Research Evaluation &amp; Validation
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Completed AI adjudication, opportunity sensitivity analysis, corpus grounding audits, and technical verification—kept strictly separate from external customer usability testing.
        </p>
      </div>

      {/* Completed Research Evaluation Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              150-Record AI Adjudication (AIReview)
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">
              n = 150 stratified
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {[
              ["Accept", "75", "50.00%"],
              ["Correct", "73", "48.67%"],
              ["Reject", "2", "1.33%"],
              ["Insufficient", "0", "0.00%"],
            ].map(([label, count, pct]) => (
              <div
                key={label}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div className="text-[11px] font-medium text-slate-500">
                  {label}
                </div>
                <div className="text-lg font-bold text-slate-900">{count}</div>
                <div className="text-[11px] text-slate-600">{pct}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            These are AI adjudication outcomes (<code>antigravity-ai-adjudicator-v1.0.0</code>), not human-ground-truth accuracy.
          </p>
        </section>

        <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Opportunity Ranking Sensitivity Analysis
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
              #1 across all views
            </span>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-700">Full eligible corpus (n = 4,572)</span>
              <span className="font-bold text-slate-900">1,780 records (#1)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-700">Non-offline subset (n = 729)</span>
              <span className="font-bold text-slate-900">271 records (#1)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-700">AI-adjudicated subset (n = 150)</span>
              <span className="font-bold text-slate-900">41 records (#1)</span>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            The Home Care &amp; Recovery Companion remained the top-ranked opportunity across all four documented sensitivity views.
          </p>
        </section>
      </div>

      {/* Technical Verification vs Customer Validation */}
      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
        <h2 className="text-sm font-bold text-slate-900">
          Technical Verification vs. Customer Validation
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Automated engineering checks (121 unit tests across 20 test files, TypeScript, ESLint, production build, and multi-viewport UI verification) confirm technical reliability of the Companion and discovery engine. Live moderated customer usability sessions have not yet been logged in <code>ResearchExperiment</code>; use the form below (when write mode is enabled) to record genuine customer validation outcomes.
        </p>
      </section>

      {experiments.length > 0 && (
        <div className="grid gap-4">
          {experiments.map((exp) => (
            <div
              key={exp.id}
              className="bg-white p-5 rounded-xl border border-slate-200 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {exp.title}
                </h2>
                <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {exp.status} • {exp.experimentType}
                </span>
              </div>
              <p className="text-xs text-slate-700">
                <strong>Hypothesis:</strong> {exp.hypothesis}
              </p>
              <div className="grid sm:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
                <div><strong>Segment:</strong> {exp.targetSegment}</div>
                <div><strong>Metric:</strong> {exp.successMetric}</div>
                <div><strong>Target:</strong> {exp.targetValue}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!readOnlyMode && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onAction(
              () =>
                fetch("/api/experiments", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title,
                    hypothesis,
                    customerProblem,
                    targetSegment,
                    proposedSolution,
                    successMetric,
                    baselineValue,
                    targetValue,
                    experimentType,
                    status: "PROPOSED",
                  }),
                }),
              "Experiment logged."
            );
            if (ok) {
              setTitle("");
              setHypothesis("");
              setCustomerProblem("");
              setProposedSolution("");
              onRefresh();
            }
          }}
          className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            Propose New Validation Experiment
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Experiment title"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={experimentType}
              onChange={(e) => setExperimentType(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="PROTOTYPE_USABILITY">Prototype Usability</option>
              <option value="CONCIERGE_MVP">Concierge MVP</option>
              <option value="LANDING_PAGE">Landing Page</option>
              <option value="FIELD_STUDY">Field Study</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={hypothesis}
            onChange={(e) => setHypothesis(e.target.value)}
            placeholder="Hypothesis (e.g., Customers who log a post-service note return to check care checklists)"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={customerProblem}
              onChange={(e) => setCustomerProblem(e.target.value)}
              placeholder="Customer problem"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              value={proposedSolution}
              onChange={(e) => setProposedSolution(e.target.value)}
              placeholder="Proposed solution"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={targetSegment}
              onChange={(e) => setTargetSegment(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={successMetric}
              onChange={(e) => setSuccessMetric(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
          >
            Save Proposed Experiment
          </button>
        </form>
      )}
    </div>
  );
}
