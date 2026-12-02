import { describe, it, expect } from "vitest";
import { computeEvaluationMetrics } from "@/services/evaluation";
import { buildDeterministicCopilotSynthesis } from "@/services/copilot";
import { ManualFeedbackInputSchema } from "@/lib/schemas";

describe("Golden Set Evaluation, Research Copilot & Manual Intake", () => {
  it("suppresses macroF1 on small convenience samples (n < 5) and flags disagreements", () => {
    const res = computeEvaluationMetrics([
      {
        goldenRecordId: "g1",
        expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        expectedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "PRICING_SURCHARGES",
        predictedFrictionCategory: "TIMING_DELAYS",
        spanIntegrityPassed: true,
      },
    ]);

    expect(res.totalEvaluatedRecords).toBe(1);
    expect(res.macroF1).toBeNull();
    expect(res.spanIntegrityRate).toBe(1);
    expect(res.sampleLimitationNotes).toContain("macroF1 suppressed");
    expect(res.results.some((r) => r.isMeaningfulError)).toBe(true);
  });

  it("computes macroF1 when sample size >= 5", () => {
    const items = Array.from({ length: 5 }, (_, i) => ({
      goldenRecordId: `g-${i}`,
      expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
      predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
      expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
      predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
      expectedFrictionCategory: "PRICING_SURCHARGES",
      predictedFrictionCategory: "PRICING_SURCHARGES",
      spanIntegrityPassed: true,
    }));

    const res = computeEvaluationMetrics(items);
    expect(res.totalEvaluatedRecords).toBe(5);
    expect(res.macroF1).toBe(1);
  });

  it("separates direct observations and counterevidence in Research Copilot and handles empty evidence honestly", () => {
    const empty = buildDeterministicCopilotSynthesis("Why do users churn?", []);
    expect(empty.sufficientEvidence).toBe(false);
    expect(empty.sampleSize).toBe(0);
    expect(empty.interpretation).toContain("Insufficient verified empirical evidence");

    const grounded = buildDeterministicCopilotSynthesis("What happens after AC service?", [
      {
        id: "r1",
        sanitizedContent: "Technician demanded extra cash for gas refill.",
        provenanceTier: "VERIFIED_PUBLIC",
        domainScope: "URBAN_COMPANY_SPECIFIC",
        occurrences: [{ id: "occ-1", sourceUrl: "https://example.com/1", source: { sourceKey: "REDDIT" } }],
        evidenceSpans: [{ exactText: "demanded extra cash", spanType: "FRICTION" }],
      },
      {
        id: "r2",
        sanitizedContent: "Technician was polite and charged exact app rate.",
        provenanceTier: "GENUINE_INTERVIEW_NOTE",
        domainScope: "URBAN_COMPANY_SPECIFIC",
        occurrences: [{ id: "occ-2", sourceUrl: null, source: { sourceKey: "DISCOVERY_INTERVIEW" } }],
        evidenceSpans: [{ exactText: "charged exact app rate", spanType: "PRAISE" }],
      },
    ]);

    expect(grounded.sufficientEvidence).toBe(true);
    expect(grounded.sampleSize).toBe(2);
    expect(grounded.directObservations).toHaveLength(1);
    expect(grounded.counterevidence).toHaveLength(1);
    expect(grounded.directObservations[0].sourceOccurrenceId).toBe("occ-1");
  });

  it("validates manual-first intake with accessedAt, contextNote, manuallyInspected, and new platforms", () => {
    const parsed = ManualFeedbackInputSchema.safeParse({
      rawContent: "Consumer forum post about Urban Company sofa cleaning quality.",
      sourceKey: "CONSUMER_FORUM",
      sourceUrl: "https://consumercomplaints.example.com/uc-sofa",
      publishedAt: "2026-11-15",
      accessedAt: "2026-12-02",
      contextNote: "Manually inspected public thread",
      manuallyInspected: true,
      provenanceTier: "UNVERIFIED_PUBLIC_CANDIDATE",
    });
    expect(parsed.success).toBe(true);
  });
});
