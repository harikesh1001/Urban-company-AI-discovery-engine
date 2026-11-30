import { describe, it, expect } from "vitest";
import {
  normalizeText,
  computeContentHash,
  checkRecordCompleteness,
  sanitizePii,
} from "@/lib/deduplication";

describe("Deduplication & Data Hygiene", () => {
  it("normalizes text by trimming, collapsing spaces, and lowercasing", () => {
    const raw = "  Groww SIP   Mandate   Failed!  \n\n ";
    expect(normalizeText(raw)).toBe("groww sip mandate failed!");
  });

  it("produces identical SHA-256 hashes for identical normalized text", () => {
    const text1 = "My SIP payment failed on HDFC Bank.";
    const text2 = "  my sip payment   failed on HDFC Bank. \n";
    expect(computeContentHash(text1)).toBe(computeContentHash(text2));
  });

  it("produces different hashes for distinct text", () => {
    const text1 = "My SIP was cancelled.";
    const text2 = "My SIP was paused.";
    expect(computeContentHash(text1)).not.toBe(computeContentHash(text2));
  });

  it("flags records that are too short (< 15 characters)", () => {
    const shortText = "app bad";
    const res = checkRecordCompleteness(shortText);
    expect(res.isFlagged).toBe(true);
    expect(res.reason).toContain("< 15 characters");
  });

  it("flags repeated spam words", () => {
    const spam = "nice nice nice nice";
    const res = checkRecordCompleteness(spam);
    expect(res.isFlagged).toBe(true);
    expect(res.reason).toContain("Repetitive word spam");
  });

  it("flags generic short feedback phrases", () => {
    const generic = "good app";
    const res = checkRecordCompleteness(generic);
    expect(res.isFlagged).toBe(true);
  });

  it("accepts valid, descriptive customer feedback", () => {
    const valid = "I started my SIP 3 months ago but had to pause because of market dip.";
    const res = checkRecordCompleteness(valid);
    expect(res.isFlagged).toBe(false);
  });

  it("sanitizes email addresses, Indian mobile numbers, and bank accounts", () => {
    const textWithPii = "Contact me at rahul.sharma@example.com or +91 98765 43210. Account 123456789012.";
    const sanitized = sanitizePii(textWithPii);

    expect(sanitized).not.toContain("rahul.sharma@example.com");
    expect(sanitized).toContain("[EMAIL_REDACTED]");

    expect(sanitized).not.toContain("98765 43210");
    expect(sanitized).toContain("[PHONE_REDACTED]");

    expect(sanitized).not.toContain("123456789012");
    expect(sanitized).toContain("[ACCOUNT_REDACTED]");
  });
});
