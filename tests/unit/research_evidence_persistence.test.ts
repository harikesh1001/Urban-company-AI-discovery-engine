import { describe, it, expect } from "vitest";
import { deduplicateEvidenceLinks } from "@/services/research";
import { blockIfReadOnlyPublicMode, isReadOnlyPublicMode } from "@/lib/api-guard";

describe("Research Evidence Relationships & API Access Guard", () => {
  it("deduplicates valid distinct evidence links", () => {
    const links = deduplicateEvidenceLinks([
      {
        evidenceSpanId: "span-1",
        sourceOccurrenceId: "occ-1",
        directionOrRole: "SUPPORTS_THEME",
        note: "Supporting quote",
      },
      {
        evidenceSpanId: "span-2",
        sourceOccurrenceId: "occ-2",
        directionOrRole: "CONTRADICTS_THEME",
        note: "Counterevidence quote",
      },
    ]);
    expect(links).toHaveLength(2);
  });

  it("rejects duplicate (evidenceSpanId, sourceOccurrenceId) relationships", () => {
    expect(() =>
      deduplicateEvidenceLinks([
        {
          evidenceSpanId: "span-1",
          sourceOccurrenceId: "occ-1",
          directionOrRole: "SUPPORTS_THEME",
          note: "First link",
        },
        {
          evidenceSpanId: "span-1",
          sourceOccurrenceId: "occ-1",
          directionOrRole: "CONTRADICTS_THEME",
          note: "Duplicate pair",
        },
      ])
    ).toThrow(/Duplicate evidence relationship/);
  });

  it("blocks mutating API requests with HTTP 403 when READ_ONLY_PUBLIC_MODE=true", () => {
    const prev = process.env.READ_ONLY_PUBLIC_MODE;
    process.env.READ_ONLY_PUBLIC_MODE = "true";
    expect(isReadOnlyPublicMode()).toBe(true);
    const res = blockIfReadOnlyPublicMode();
    expect(res).not.toBeNull();
    expect(res?.status).toBe(403);
    process.env.READ_ONLY_PUBLIC_MODE = prev;
  });

  it("allows mutating API requests when READ_ONLY_PUBLIC_MODE is not true", () => {
    const prev = process.env.READ_ONLY_PUBLIC_MODE;
    process.env.READ_ONLY_PUBLIC_MODE = "false";
    expect(isReadOnlyPublicMode()).toBe(false);
    expect(blockIfReadOnlyPublicMode()).toBeNull();
    process.env.READ_ONLY_PUBLIC_MODE = prev;
  });
});
