import { describe, expect, it, vi } from "vitest";

const { mockRows } = vi.hoisted(() => ({
  mockRows: [
    {
      sourceRecordId: "rec-ai-1",
      classificationSource: "AI_CANDIDATE",
      aspectTagsJson: [
        {
          serviceCategory: "AC_APPLIANCE",
          journeyStage: "FULFILLMENT_DELIVERY",
          frictionCategory: "TIMING_DELAYS",
          aspectSentiment: "NEGATIVE",
        },
      ],
      sourceRecord: {
        occurrences: [{ id: "occ-1", source: { sourceKey: "GOOGLE_PLAY" } }],
        evidenceSpans: [{ id: "sp-1", exactText: "Technician arrived 2 hours late", spanType: "FRICTION" }],
      },
    },
    {
      sourceRecordId: "rec-off-1",
      classificationSource: "OFFLINE_HEURISTIC",
      aspectTagsJson: [
        {
          serviceCategory: "HOME_CLEANING",
          journeyStage: "FULFILLMENT_DELIVERY",
          frictionCategory: "SERVICE_QUALITY",
          aspectSentiment: "NEGATIVE",
        },
      ],
      sourceRecord: {
        occurrences: [{ id: "occ-2", source: { sourceKey: "APP_STORE" } }],
        evidenceSpans: [{ id: "sp-2", exactText: "Cleaning was incomplete", spanType: "FRICTION" }],
      },
    },
    {
      sourceRecordId: "rec-off-2",
      classificationSource: "OFFLINE_HEURISTIC",
      aspectTagsJson: [
        {
          serviceCategory: "SALON_SPA",
          journeyStage: "FULFILLMENT_DELIVERY",
          frictionCategory: "NONE_OR_PRAISE",
          aspectSentiment: "POSITIVE",
        },
      ],
      sourceRecord: {
        occurrences: [{ id: "occ-3", source: { sourceKey: "GOOGLE_PLAY" } }],
        evidenceSpans: [{ id: "sp-3", exactText: "Beautician was polite and on time", spanType: "PRAISE" }],
      },
    },
  ],
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    aIClassification: {
      findMany: async ({ where }: any) => {
        if (where?.classificationSource?.not === "OFFLINE_HEURISTIC") {
          return mockRows.filter((r) => r.classificationSource !== "OFFLINE_HEURISTIC");
        }
        return mockRows;
      },
    },
  },
}));

import { computeProvenanceSplitEvaluation } from "@/services/evaluation";
import { selectStratifiedValidationSample } from "@/services/validationSample";
import { getEvidenceLedDiscoverySynthesis } from "@/services/discoverySynthesis";

describe("Phase 2B Final Corpus Quality & Discovery Audit", () => {
  it("computes provenance-split automated checks and suppresses accuracy when human labels = 0", () => {
    const report = computeProvenanceSplitEvaluation([
      {
        sourceRecordId: "r1",
        classificationSource: "AI_CANDIDATE",
        abstained: false,
        spansTotal: 2,
        spansExactMatched: 2,
      },
      {
        sourceRecordId: "r2",
        classificationSource: "OFFLINE_HEURISTIC",
        abstained: true,
        spansTotal: 1,
        spansExactMatched: 1,
      },
    ]);

    expect(report.overall.automatedChecks.abstentionRate).toBe(0.5);
    expect(report.overall.automatedChecks.evidenceSpanGroundingRate).toBe(1);
    expect(report.overall.humanVerifiedMetrics.accuracyVerified).toBe(false);
    expect(report.overall.humanVerifiedMetrics.overallAgreement).toBeNull();
    expect(report.byProvenance["OFFLINE_HEURISTIC"].automatedChecks.abstentionRate).toBe(1);
  });

  it("generates reproducible stratified validation samples across provenances and strata", () => {
    const pool = [
      ...Array.from({ length: 60 }, (_, i) => ({
        classificationId: `ai-${i}`,
        sourceRecordId: `rec-ai-${i}`,
        classificationSource: "AI_CANDIDATE",
        aspectTags: [
          {
            serviceCategory: i % 2 === 0 ? "AC_APPLIANCE" : "HOME_CLEANING",
            aspectSentiment: i % 3 === 0 ? "POSITIVE" : "NEGATIVE",
            journeyStage: "FULFILLMENT_DELIVERY",
            frictionCategory: i % 3 === 0 ? "NONE_OR_PRAISE" : "TIMING_DELAYS",
          },
        ],
      })),
      ...Array.from({ length: 30 }, (_, i) => ({
        classificationId: `fb-${i}`,
        sourceRecordId: `rec-fb-${i}`,
        classificationSource: "DETERMINISTIC_FALLBACK",
        aspectTags: [
          {
            serviceCategory: "OTHER_OR_UNSPECIFIED",
            aspectSentiment: "NEUTRAL",
            journeyStage: "UNSPECIFIED_OR_AMBIGUOUS",
            frictionCategory: "OTHER_UNCATEGORIZED",
          },
        ],
      })),
      ...Array.from({ length: 90 }, (_, i) => ({
        classificationId: `off-${i}`,
        sourceRecordId: `rec-off-${i}`,
        classificationSource: "OFFLINE_HEURISTIC",
        aspectTags: [
          {
            serviceCategory: i % 2 === 0 ? "SALON_SPA" : "REPAIR_MAINTENANCE",
            aspectSentiment: i % 2 === 0 ? "POSITIVE" : "NEGATIVE",
            journeyStage: "POST_SERVICE",
            frictionCategory: i % 2 === 0 ? "NONE_OR_PRAISE" : "WARRANTY_SUPPORT",
          },
        ],
      })),
    ];

    const sampleA = selectStratifiedValidationSample(pool);
    const sampleB = selectStratifiedValidationSample(pool);

    expect(sampleA).toHaveLength(150);
    expect(sampleA.map((s) => s.sourceRecordId)).toEqual(
      sampleB.map((s) => s.sourceRecordId)
    );
    expect(sampleA.filter((s) => s.classificationSource === "AI_CANDIDATE")).toHaveLength(50);
    expect(
      sampleA.filter((s) => s.classificationSource === "DETERMINISTIC_FALLBACK")
    ).toHaveLength(25);
    expect(
      sampleA.filter((s) => s.classificationSource === "OFFLINE_HEURISTIC")
    ).toHaveLength(75);
  });

  it("supports opportunity sensitivity analysis excluding OFFLINE_HEURISTIC and excludes synthetic scenarios", async () => {
    const full = await getEvidenceLedDiscoverySynthesis({ excludeOfflineHeuristic: false });
    const noOffline = await getEvidenceLedDiscoverySynthesis({ excludeOfflineHeuristic: true });

    expect(full.denominatorUsed).toBe(3);
    expect(noOffline.denominatorUsed).toBe(1);
    expect(full.syntheticScenarios).toHaveLength(12);
    expect(
      full.themes.find((t) => t.frictionCategory === "SERVICE_QUALITY")?.drivenByOfflineHeuristic
    ).toBe(true);
    expect(
      noOffline.themes.find((t) => t.frictionCategory === "TIMING_DELAYS")?.uniqueSupportingRecords
    ).toBe(1);
  });
});
