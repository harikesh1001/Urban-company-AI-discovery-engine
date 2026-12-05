import { describe, it, expect } from "vitest";
import {
  normalizeText,
  computeContentHash,
  computeRawIntegritySha256,
  createSourceScopedPseudonym,
  normalizeCanonicalUrl,
  detectLanguage,
  checkRecordCompleteness,
  sanitizePii,
} from "@/lib/deduplication";

describe("Urban Company Deduplication, Provenance & PII Hygiene", () => {
  it("normalizes text by trimming, collapsing spaces, and lowercasing", () => {
    const raw = "  Urban Company   AC   Repair   Delayed!  \n\n ";
    expect(normalizeText(raw)).toBe("urban company ac repair delayed!");
  });

  it("produces identical SHA-256 hashes for identical normalized text", () => {
    const text1 = "My Urban Company AC technician arrived late.";
    const text2 = "  my urban company ac   technician arrived late. \n";
    expect(computeContentHash(text1)).toBe(computeContentHash(text2));
  });

  it("produces raw integrity SHA-256 sensitive to exact raw text", () => {
    const text1 = "My Urban Company AC technician arrived late.";
    const text2 = "My Urban Company AC technician arrived late. ";
    expect(computeRawIntegritySha256(text1)).not.toBe(computeRawIntegritySha256(text2));
  });

  it("creates deterministic source-scoped pseudonyms without exposing raw handles", () => {
    const p1 = createSourceScopedPseudonym("REDDIT", "u/rahul_blr", "salt-1");
    const p2 = createSourceScopedPseudonym("REDDIT", "u/rahul_blr", "salt-1");
    const p3 = createSourceScopedPseudonym("TRUSTPILOT", "u/rahul_blr", "salt-1");

    expect(p1).toBe(p2);
    expect(p1).not.toBe(p3);
    expect(p1).toMatch(/^REDDIT_User_[a-f0-9]{8}$/);
    expect(p1).not.toContain("rahul_blr");
  });

  it("requires PSEUDONYM_SALT in hosted environments", () => {
    const originalSalt = process.env.PSEUDONYM_SALT;
    const originalVercel = process.env.VERCEL;

    delete process.env.PSEUDONYM_SALT;
    process.env.VERCEL = "1";

    try {
      expect(() =>
        createSourceScopedPseudonym("REDDIT", "u/test_user")
      ).toThrow(/PSEUDONYM_SALT is required/);
    } finally {
      if (originalSalt === undefined) {
        delete process.env.PSEUDONYM_SALT;
      } else {
        process.env.PSEUDONYM_SALT = originalSalt;
      }

      if (originalVercel === undefined) {
        delete process.env.VERCEL;
      } else {
        process.env.VERCEL = originalVercel;
      }
    }
  });

  it("normalizes canonical URLs by stripping UTM tracking parameters and trailing slashes", () => {
    const url = "https://www.reddit.com/r/bangalore/comments/abc123/urban_company/?utm_source=share&utm_medium=web2x";
    expect(normalizeCanonicalUrl(url)).toBe(
      "https://www.reddit.com/r/bangalore/comments/abc123/urban_company"
    );
  });

  it("detects English, Hindi/Devanagari, and Hinglish text", () => {
    expect(detectLanguage("The plumber arrived on time and fixed the sink.").languageCode).toBe("en");
    expect(detectLanguage("सर्विस बहुत अच्छी थी और समय पर हुई।").languageCode).toBe("hi");
    expect(detectLanguage("Bhai technician bahut late aaya aur extra paisa manga.").languageCode).toBe("hi-Latn");
  });

  it("flags records that are too short (< 15 characters)", () => {
    const res = checkRecordCompleteness("app bad");
    expect(res.isFlagged).toBe(true);
    expect(res.reason).toContain("< 15 characters");
  });

  it("flags repeated spam words", () => {
    const res = checkRecordCompleteness("nice nice nice nice");
    expect(res.isFlagged).toBe(true);
    expect(res.reason).toContain("Repetitive word spam");
  });

  it("accepts valid, descriptive Urban Company customer feedback", () => {
    const valid = "Booked bathroom cleaning in Pune; professional arrived on time but missed grout stains.";
    const res = checkRecordCompleteness(valid);
    expect(res.isFlagged).toBe(false);
  });

  it("sanitizes email addresses, Indian mobile numbers, and long numeric IDs while preserving non-PII phrases like kitchen floor and block", () => {
    const textWithPii =
      "Contact me at rahul.sharma@example.com or +91 98765 43210. Order 123456789012. They cleaned the kitchen floor and bathroom block well.";
    const sanitized = sanitizePii(textWithPii);

    expect(sanitized).not.toContain("rahul.sharma@example.com");
    expect(sanitized).toContain("[EMAIL_REDACTED]");

    expect(sanitized).not.toContain("98765 43210");
    expect(sanitized).toContain("[PHONE_REDACTED]");

    expect(sanitized).toContain("kitchen floor");
    expect(sanitized).toContain("block");
  });
});
