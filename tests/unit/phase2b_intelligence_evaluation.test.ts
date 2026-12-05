import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({
  prisma: {
    aIClassification: {
      findMany: async () => [
        {
          sourceRecordId: "rec_1",
          reportedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
          aspectTagsJson: [
            {
              journeyStage: "FULFILLMENT_DELIVERY",
              aspectSentiment: "NEGATIVE",
              serviceCategory: "AC_APPLIANCE",
              frictionCategory: "PRICING_SURCHARGES",
            },
            {
              journeyStage: "POST_SERVICE",
              aspectSentiment: "NEGATIVE",
              serviceCategory: "AC_APPLIANCE",
              frictionCategory: "WARRANTY_SUPPORT",
            },
          ],
          sourceRecord: {
            id: "rec_1",
            evidenceSpans: [
              { exactText: "Charged extra after booking", spanType: "FRICTION" },
            ],
          },
        },
        {
          sourceRecordId: "rec_2",
          reportedRepeatBehavior: "REPEAT_BOOKING_EXPLICITLY_REPORTED",
          aspectTagsJson: [
            {
              journeyStage: "FULFILLMENT_DELIVERY",
              aspectSentiment: "POSITIVE",
              serviceCategory: "HOME_CLEANING",
              frictionCategory: "NONE_OR_PRAISE",
            },
          ],
          sourceRecord: {
            id: "rec_2",
            evidenceSpans: [
              { exactText: "Always on time", spanType: "PRAISE" },
            ],
          },
        },
      ],
    },
  },
  db: {},
}));

import { getCustomerJourneyIntelligence } from "@/services/journeyIntelligence";
import { computeEvaluationMetrics } from "@/services/evaluation";
import * as themesRoute from "@/app/api/themes/route";
import * as oppsRoute from "@/app/api/opportunities/route";

describe("Phase 2B Customer Journey, Multi-Label Evaluation & Read-Only Safety", () => {
  it("reconstructs journey stages counting unique SourceRecords without double-counting", async () => {
    const journey = await getCustomerJourneyIntelligence();
    expect(journey.totalClassifiedUniqueRecords).toBe(2);

    const fulfillment = journey.stages.find(
      (s) => s.stage === "FULFILLMENT_DELIVERY"
    );
    expect(fulfillment?.uniqueRecordCount).toBe(2);
    expect(fulfillment?.negativeCount).toBe(1);
    expect(fulfillment?.positiveCount).toBe(1);

    const postService = journey.stages.find((s) => s.stage === "POST_SERVICE");
    expect(postService?.uniqueRecordCount).toBe(1);
    expect(postService?.repeatSignals.nonReturnReported).toBe(1);
  });

  it("blocks public theme & opportunity mutations in READ_ONLY_PUBLIC_MODE", async () => {
    const prev = process.env.READ_ONLY_PUBLIC_MODE;
    process.env.READ_ONLY_PUBLIC_MODE = "true";

    const themeRes = await themesRoute.POST(
      new NextRequest("http://localhost:3002/api/themes", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    const oppRes = await oppsRoute.POST(
      new NextRequest("http://localhost:3002/api/opportunities", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );

    expect(themeRes.status).toBe(403);
    expect(oppRes.status).toBe(403);

    if (prev !== undefined) process.env.READ_ONLY_PUBLIC_MODE = prev;
    else delete process.env.READ_ONLY_PUBLIC_MODE;
  });

  it("computes multi-class confusion matrix and per-class metrics accurately", () => {
    const evalRes = computeEvaluationMetrics([
      {
        goldenRecordId: "g1",
        expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        expectedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
        predictedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
        expectedFrictionCategory: "WARRANTY_SUPPORT",
        predictedFrictionCategory: "WARRANTY_SUPPORT",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g2",
        expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "PRICING_SURCHARGES",
        predictedFrictionCategory: "PRICING_SURCHARGES",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g3",
        expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "SERVICE_QUALITY",
        predictedFrictionCategory: "SERVICE_QUALITY",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g4",
        expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        expectedRepeatBehavior: "REPEAT_BOOKING_EXPLICITLY_REPORTED",
        predictedRepeatBehavior: "REPEAT_BOOKING_EXPLICITLY_REPORTED",
        expectedFrictionCategory: "NONE_OR_PRAISE",
        predictedFrictionCategory: "NONE_OR_PRAISE",
        spanIntegrityPassed: true,
      },
      {
        goldenRecordId: "g5",
        expectedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        predictedRelationshipType: "CONFIRMED_UC_CUSTOMER",
        expectedRepeatBehavior: "NO_REPEAT_INFORMATION",
        predictedRepeatBehavior: "NO_REPEAT_INFORMATION",
        expectedFrictionCategory: "TIMING_DELAYS",
        predictedFrictionCategory: "TIMING_DELAYS",
        spanIntegrityPassed: true,
      },
    ]);

    expect(evalRes.overallAccuracy).toBe(1);
    expect(evalRes.macroF1).toBe(1);
    expect(evalRes.spanIntegrityRate).toBe(1);
  });
});
