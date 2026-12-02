import { describe, it, expect } from "vitest";
import {
  ClassificationOutputSchema,
  ManualFeedbackInputSchema,
  DomainScopeEnum,
  ProvenanceTierEnum,
  ServiceCategoryEnum,
  JourneyStageEnum,
  FrictionCategoryEnum,
} from "@/lib/schemas";

describe("Urban Company Schema Validation & Guardrails", () => {
  it("validates compliant structured Urban Company classification output", () => {
    const validOutput = {
      domainScope: "URBAN_COMPANY_SPECIFIC",
      customerRelationshipType: "CONFIRMED_UC_CUSTOMER",
      reportedRepeatBehavior: "EXPLICIT_NON_RETURN_REPORTED",
      epistemicClaimBasis: "DIRECT_OBSERVATION",
      aspectTags: [
        {
          serviceCategory: "AC_APPLIANCE",
          journeyStage: "FULFILLMENT_DELIVERY",
          frictionCategory: "PRICING_SURCHARGES",
          aspectSentiment: "NEGATIVE",
          decisionFactor: "Hidden gas refill charges",
        },
      ],
      evidenceSpans: [
        {
          exactText: "technician demanded extra 1800 for gas refill",
          spanType: "FRICTION",
        },
      ],
      uncertaintyFlag: "NONE",
      confidenceScore: 0.91,
      explanation: "Directly grounded in customer quote about unexpected AC gas refill fee.",
    };

    const parsed = ClassificationOutputSchema.safeParse(validOutput);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid journey stages or service categories", () => {
    const invalidOutput = {
      domainScope: "URBAN_COMPANY_SPECIFIC",
      customerRelationshipType: "UNCLEAR_RELATIONSHIP",
      reportedRepeatBehavior: "NO_REPEAT_INFORMATION",
      epistemicClaimBasis: "DIRECT_OBSERVATION",
      aspectTags: [
        {
          serviceCategory: "CRYPTO_TRADING",
          journeyStage: "RANDOM_STAGE",
          frictionCategory: "PRICING_SURCHARGES",
          aspectSentiment: "NEGATIVE",
        },
      ],
      evidenceSpans: [],
      uncertaintyFlag: "NONE",
      confidenceScore: 0.5,
      explanation: "Invalid enums.",
    };

    const parsed = ClassificationOutputSchema.safeParse(invalidOutput);
    expect(parsed.success).toBe(false);
  });

  it("exposes expected Urban Company enum values", () => {
    expect(DomainScopeEnum.options).toContain("URBAN_COMPANY_SPECIFIC");
    expect(ProvenanceTierEnum.options).toContain("VERIFIED_PUBLIC");
    expect(ServiceCategoryEnum.options).toContain("HOME_CLEANING");
    expect(JourneyStageEnum.options).toContain("POST_SERVICE");
    expect(FrictionCategoryEnum.options).toContain("PRICING_SURCHARGES");
  });

  it("validates manual feedback entries with URL", () => {
    const entry = {
      rawContent: "Booked Urban Company AC servicing in Bangalore and the technician arrived 45 minutes late.",
      sourceKey: "GOOGLE_PLAY",
      sourceUrl: "https://play.google.com/store/apps/details?id=com.urbanclap.urbanclap",
    };

    const parsed = ManualFeedbackInputSchema.safeParse(entry);
    expect(parsed.success).toBe(true);
  });

  it("rejects manual entries with fewer than 15 characters", () => {
    const entry = {
      rawContent: "Too short",
      sourceKey: "REDDIT",
    };

    const parsed = ManualFeedbackInputSchema.safeParse(entry);
    expect(parsed.success).toBe(false);
  });
});
