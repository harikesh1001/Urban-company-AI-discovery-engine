import { describe, expect, it } from "vitest";
import { computeEvaluationMetrics } from "@/services/evaluation";

describe("Phase 2A Evaluation Metrics & Sample Size Guards", () => {
  it("suppresses macroF1 and overallAccuracy when Golden Set sample size < 5", () => {
    const res = computeEvaluationMetrics([
      {
        goldenRecordId: "g1",
        expectedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        predictedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "SERVICE_QUALITY",
        predictedFrictionCategory: "SERVICE_QUALITY",
        spanIntegrityPassed: true,
      },
    ]);

    expect(res.totalEvaluatedRecords).toBe(1);
    expect(res.macroF1).toBeNull();
    expect(res.overallAccuracy).toBeNull();
    expect(res.sampleLimitationNotes).toContain("Insufficient sample size");
  });

  it("computes per-class precision, recall, F1, confusion matrix, and overallAccuracy when n >= 5", () => {
    const res = computeEvaluationMetrics([
      {
        goldenRecordId: "g1",
        expectedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        predictedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "SERVICE_QUALITY",
        predictedFrictionCategory: "SERVICE_QUALITY",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g2",
        expectedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        predictedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "SERVICE_QUALITY",
        predictedFrictionCategory: "SERVICE_QUALITY",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g3",
        expectedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        predictedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        expectedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
        predictedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
        expectedFrictionCategory: "PRICING_SURCHARGES",
        predictedFrictionCategory: "PRICING_SURCHARGES",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g4",
        expectedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        predictedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        expectedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "PRICING_SURCHARGES",
        predictedFrictionCategory: "SERVICE_QUALITY",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g5",
        expectedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        predictedRelationshipType: "UC_SERVICE_EXPERIENCE_REPORTED",
        expectedRepeatBehavior: "REPEAT_BOOKING_EXPLICITLY_REPORTED",
        predictedRepeatBehavior: "REPEAT_BOOKING_EXPLICITLY_REPORTED",
        expectedFrictionCategory: "NONE_OR_PRAISE",
        predictedFrictionCategory: "NONE_OR_PRAISE",
        spanIntegrityPassed: true,
      },
    ]);

    expect(res.totalEvaluatedRecords).toBe(5);
    expect(res.overallAccuracy).toBe(0.8);
    expect(res.macroF1).not.toBeNull();
    expect(res.perClassMetrics.NONE_OR_PRAISE.f1).toBe(1);
    expect(res.perClassMetrics.PRICING_SURCHARGES.recall).toBe(0.5);
    expect(res.confusionMatrix.PRICING_SURCHARGES.SERVICE_QUALITY).toBe(1);
    expect(res.spanIntegrityRate).toBe(1);
  });
});
