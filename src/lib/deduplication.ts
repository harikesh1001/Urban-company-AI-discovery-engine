import crypto from "crypto";

/**
 * Normalizes input text by removing redundant whitespace, stripping invisible characters,
 * and converting to lowercase for deterministic comparison.
 */
export function normalizeText(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Computes a SHA-256 content hash of normalized text for exact deduplication.
 */
export function computeContentHash(text: string): string {
  const normalized = normalizeText(text);
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export interface CompletenessCheckResult {
  isFlagged: boolean;
  reason?: string;
}

/**
 * Evaluates whether a raw customer feedback record meets quality and completeness standards
 * for product management analysis.
 */
export function checkRecordCompleteness(text: string): CompletenessCheckResult {
  if (!text || text.trim().length === 0) {
    return { isFlagged: true, reason: "Empty text" };
  }

  const trimmed = text.trim();

  // Flag records that are too brief to contain actionable context
  if (trimmed.length < 15) {
    return {
      isFlagged: true,
      reason: "Insufficient length (< 15 characters). Lacks context for SIP diagnosis.",
    };
  }

  // Check for repeated spam words (e.g. "good good good good", "nice nice nice")
  const words = trimmed.toLowerCase().split(/\s+/);
  if (words.length >= 4) {
    const uniqueWords = new Set(words);
    if (uniqueWords.size === 1) {
      return {
        isFlagged: true,
        reason: "Repetitive word spam without actionable signal.",
      };
    }
  }

  // Check for non-informative feedback (e.g., single generic words like "good app", "bad", "update please")
  const genericShortPhrases = [
    "good app",
    "nice app",
    "best app",
    "worst app",
    "bad app",
    "bakwas",
    "superb",
    "ok",
    "okay",
    "5 star",
    "1 star",
  ];
  if (genericShortPhrases.includes(trimmed.toLowerCase())) {
    return {
      isFlagged: true,
      reason: "Generic sentiment without specific SIP or mutual fund context.",
    };
  }

  return { isFlagged: false };
}

/**
 * Strips personally identifiable information (PII) including 10-digit Indian phone numbers,
 * email addresses, and potential bank account/folio references before submitting to AI models.
 */
export function sanitizePii(text: string): string {
  if (!text) return "";

  let cleaned = text;

  // Mask email addresses
  cleaned = cleaned.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    "[EMAIL_REDACTED]"
  );

  // Mask 10-digit Indian phone numbers (prefixed with +91, 91, 0, or standalone)
  cleaned = cleaned.replace(
    /(?:\+91[-\s]?|91[-\s]?|0)?[6-9]\d{4}[-\s]?\d{5}\b/g,
    "[PHONE_REDACTED]"
  );

  // Mask apparent 9 to 18-digit bank account or folio numbers
  cleaned = cleaned.replace(/\b\d{11,18}\b/g, "[ACCOUNT_REDACTED]");

  return cleaned;
}
