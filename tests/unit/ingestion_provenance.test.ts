import { describe, it, expect } from "vitest";
import { normalizeCanonicalUrl, computeContentHash, computeRawIntegritySha256 } from "@/lib/deduplication";

describe("Ingestion Provenance & Duplicate Occurrence Preservation", () => {
  it("normalizes canonical URLs while preserving distinct post paths", () => {
    const a = normalizeCanonicalUrl("https://www.reddit.com/r/india/comments/xyz/uc_review/?utm_source=x");
    const b = normalizeCanonicalUrl("https://www.reddit.com/r/india/comments/xyz/uc_review/");
    expect(a).toBe(b);
  });

  it("computes identical contentHash for whitespace-differing duplicates while preserving distinct rawIntegritySha256", () => {
    const raw1 = "Urban Company AC technician asked for extra 1500 rupees.";
    const raw2 = "  Urban Company AC technician asked for extra 1500 rupees.  ";
    expect(computeContentHash(raw1)).toBe(computeContentHash(raw2));
    expect(computeRawIntegritySha256(raw1)).not.toBe(computeRawIntegritySha256(raw2));
  });
});
