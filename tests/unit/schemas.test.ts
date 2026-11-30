import { describe, it, expect } from "vitest";
import { ClassificationOutputSchema, ManualEntrySchema } from "@/lib/schemas";

describe("Schema Validation & Guardrails", () => {
  it("validates compliant structured classification output", () => {
    const validOutput = {
      lifecycleStage: "EARLY_HABIT",
      triggers: ["Market Dip"],
      investorMotivations: ["Wealth Accumulation"],
      expectations: ["Positive Returns"],
      behaviors: ["Paused SIP"],
      concerns: ["Market Volatility"],
      workarounds: [],
      continuationOutcome: "PAUSED",
      explicitlyStatedAttributes: {
        bank: "HDFC Bank",
      },
      verbatimEvidenceSpans: [
        { field: "concern", tag: "Market Volatility", quote: "portfolio is red" },
      ],
      confidenceScore: 0.92,
      uncertaintyFlag: "NONE",
      aiReasoning: "Grounded directly in text.",
    };

    const parsed = ClassificationOutputSchema.safeParse(validOutput);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid lifecycle stages", () => {
    const invalidOutput = {
      lifecycleStage: "RANDOM_STAGE",
      triggers: [],
      investorMotivations: [],
      expectations: [],
      behaviors: [],
      concerns: [],
      workarounds: [],
      continuationOutcome: "ACTIVE_CONTINUING",
      explicitlyStatedAttributes: {},
      verbatimEvidenceSpans: [],
      confidenceScore: 0.5,
    };

    const parsed = ClassificationOutputSchema.safeParse(invalidOutput);
    expect(parsed.success).toBe(false);
  });

  it("validates manual feedback entries with URL or empty URL", () => {
    const entry = {
      originalText: "I have been investing in Groww SIP for 6 months.",
      sourceType: "PLAY_STORE",
      sourceUrl: "https://play.google.com/store/apps/details?id=com.nextbillion.groww",
    };

    const parsed = ManualEntrySchema.safeParse(entry);
    expect(parsed.success).toBe(true);
  });

  it("rejects manual entries with fewer than 10 characters", () => {
    const entry = {
      originalText: "Too short",
      sourceType: "REDDIT",
    };

    const parsed = ManualEntrySchema.safeParse(entry);
    expect(parsed.success).toBe(false);
  });
});
