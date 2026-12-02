import { describe, it, expect } from "vitest";
import { deterministicClassify, extractValidatedSpans } from "@/services/classification";
import { sanitizePii } from "@/lib/deduplication";

describe("Classification Span Validation & Deterministic Fallback", () => {
  it("extracts exact character-offset evidence spans present in sanitized text", () => {
    const sanitized =
      "Booked Urban Company AC service. Technician demanded extra cash for gas refill. Contact [EMAIL_REDACTED]";
    const spans = extractValidatedSpans(sanitized, [
      { exactText: "Technician demanded extra cash for gas refill", spanType: "FRICTION" },
      { exactText: "hallucinated quote not in text", spanType: "FRICTION" },
    ]);

    expect(spans).toHaveLength(1);
    expect(spans[0].startOffset).toBe(sanitized.indexOf("Technician demanded extra cash for gas refill"));
    expect(spans[0].endOffset).toBe(spans[0].startOffset + "Technician demanded extra cash for gas refill".length);
  });

  it("marks deterministic fallback with null confidenceScore and FALLBACK_DEGRADED", () => {
    const result = deterministicClassify(
      "Urban Company plumber arrived 2 hours late and charged extra."
    );
    expect(result.confidenceScore).toBeNull();
    expect(result.uncertaintyFlag).toBe("FALLBACK_DEGRADED");
    expect(result.domainScope).toBe("URBAN_COMPANY_SPECIFIC");
    expect(result.aspectTags.length).toBeGreaterThan(0);
  });
});
