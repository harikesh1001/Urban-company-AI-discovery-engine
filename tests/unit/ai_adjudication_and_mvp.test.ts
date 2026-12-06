import { describe, expect, it, vi } from "vitest";

const { storedReviews } = vi.hoisted(() => ({
  storedReviews: new Map<string, any>(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    aIReview: {
      upsert: async ({ where, update, create }: any) => {
        const existing = storedReviews.get(where.classificationId);
        const row = existing
          ? { ...existing, ...update }
          : { id: `air_${storedReviews.size + 1}`, ...create };
        storedReviews.set(where.classificationId, row);
        return row;
      },
      findMany: async () => Array.from(storedReviews.values()),
    },
  },
}));

import {
  computeAIAdjudicationMetrics,
  getAIAdjudicationSummary,
  upsertAIReview,
} from "@/services/aiAdjudication";

describe("Autonomous AI Adjudication Service (AI_REVIEWED)", () => {
  it("persists AIReview idempotently without duplicating rows and never labels as human ground truth", async () => {
    await upsertAIReview({
      classificationId: "cls-1",
      sourceRecordId: "rec-1",
      originalProvenance: "OFFLINE_HEURISTIC",
      verdict: "ACCEPT",
      originalClassificationJson: { frictionCategory: "TIMING_DELAYS" },
      adjudicatedClassificationJson: { frictionCategory: "TIMING_DELAYS" },
      supportingQuote: "Technician arrived 2 hours late",
      spanStartOffset: 0,
      spanEndOffset: 30,
      explanation: "Exact match on timing delay.",
      confidenceLevel: 0.9,
      identifiedAmbiguity: null,
    });

    // Idempotent re-run updates existing row instead of duplicating
    await upsertAIReview({
      classificationId: "cls-1",
      sourceRecordId: "rec-1",
      originalProvenance: "OFFLINE_HEURISTIC",
      verdict: "CORRECT",
      originalClassificationJson: { frictionCategory: "TIMING_DELAYS" },
      adjudicatedClassificationJson: { frictionCategory: "WARRANTY_SUPPORT" },
      supportingQuote: "Technician arrived 2 hours late",
      spanStartOffset: 0,
      spanEndOffset: 30,
      explanation: "Updated after deeper review.",
      confidenceLevel: 0.85,
      identifiedAmbiguity: null,
    });

    const summary = await getAIAdjudicationSummary();
    expect(summary.metricType).toBe("AI_ADJUDICATION_METRICS_NOT_HUMAN_GROUND_TRUTH");
    expect(summary.totalAdjudicated).toBe(1);
    expect(summary.counts.corrected).toBe(1);
  });

  it("computes provenance-split AI adjudication rates and confidence distribution", () => {
    const metrics = computeAIAdjudicationMetrics([
      { verdict: "ACCEPT", originalProvenance: "AI_CANDIDATE", confidenceLevel: 0.9, identifiedAmbiguity: null },
      { verdict: "CORRECT", originalProvenance: "AI_CANDIDATE", confidenceLevel: 0.75, identifiedAmbiguity: "Mixed" },
      { verdict: "REJECT", originalProvenance: "DETERMINISTIC_FALLBACK", confidenceLevel: 0.88, identifiedAmbiguity: null },
      { verdict: "INSUFFICIENT_EVIDENCE", originalProvenance: "OFFLINE_HEURISTIC", confidenceLevel: 0.6, identifiedAmbiguity: "Too short" },
    ]);

    expect(metrics.totalAdjudicated).toBe(4);
    expect(metrics.acceptanceRatePct).toBe(25);
    expect(metrics.correctionRatePct).toBe(25);
    expect(metrics.rejectionRatePct).toBe(25);
    expect(metrics.insufficientEvidenceRatePct).toBe(25);
    expect(metrics.byProvenance["AI_CANDIDATE"].agreementRatePct).toBe(50);
    expect(metrics.confidenceDistribution).toEqual({
      highGte085: 2,
      medium065To084: 1,
      lowLt065: 1,
    });
  });
});
