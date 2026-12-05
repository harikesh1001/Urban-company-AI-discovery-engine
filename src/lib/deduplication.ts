import crypto from "crypto";

/**
 * Normalizes input text (NFKC Unicode, collapsed whitespace, lowercase)
 * for deterministic deduplication hashing.
 */
export function normalizeText(text: string): string {
  if (!text) return "";
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Computes a SHA-256 content hash of normalized text for analytical deduplication.
 * Note: Analytical deduplication MUST NOT discard SourceOccurrence provenance rows.
 */
export function computeContentHash(text: string): string {
  const normalized = normalizeText(text);
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Computes an irreversible SHA-256 integrity checksum of raw pre-sanitized capture.
 */
export function computeRawIntegritySha256(rawText: string): string {
  return crypto.createHash("sha256").update(rawText, "utf8").digest("hex");
}

/**
 * Generates a source-scoped pseudonymous author identifier using keyed HMAC-SHA256.
 * Cross-platform author matching is strictly prohibited.
 */
export function createSourceScopedPseudonym(
  sourceKey: string,
  rawHandle?: string | null,
  salt?: string
): string | null {
  if (!rawHandle || !rawHandle.trim()) return null;

  const effectiveSalt =
    salt ??
    process.env.PSEUDONYM_SALT ??
    (process.env.VERCEL === "1" || process.env.NODE_ENV === "production"
      ? null
      : "uc-local-dev-salt");

  if (!effectiveSalt) {
    throw new Error(
      "PSEUDONYM_SALT is required in hosted and production environments."
    );
  }

  const digest = crypto
    .createHmac("sha256", effectiveSalt)
    .update(`${sourceKey}:${rawHandle.trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 8);
  return `${sourceKey}_User_${digest}`;
}

/**
 * Normalizes a canonical HTTPS source URL (strips tracking params, hashes, trailing slashes).
 */
export function normalizeCanonicalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return rawUrl.trim();
    const trackingParams = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"];
    for (const p of trackingParams) {
      parsed.searchParams.delete(p);
    }
    parsed.hash = "";
    const normalized = parsed.toString();
    return normalized.endsWith("/") && parsed.pathname !== "/" ? normalized.slice(0, -1) : normalized;
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Lightweight deterministic language detection (English, Hindi Devanagari, Romanized Hinglish).
 */
export function detectLanguage(text: string): { languageCode: string; isMultilingual: boolean } {
  if (/[\u0900-\u097F]/.test(text)) {
    return { languageCode: "hi", isMultilingual: true };
  }
  const hinglishMarkers = /\b(hai|hain|nahi|nhi|karwa|karwaya|bahut|bekar|bakwas|kachra|paise|paisa|acchi|accha|theek|thoda|kyu|kya)\b/i;
  if (hinglishMarkers.test(text)) {
    return { languageCode: "hi-Latn", isMultilingual: true };
  }
  return { languageCode: "en", isMultilingual: false };
}

export interface CompletenessCheckResult {
  isFlagged: boolean;
  reason?: string;
}

/**
 * Evaluates whether customer feedback meets minimum completeness standards
 * for Urban Company discovery analysis.
 */
export function checkRecordCompleteness(text: string): CompletenessCheckResult {
  if (!text || text.trim().length === 0) {
    return { isFlagged: true, reason: "Empty text" };
  }

  const trimmed = text.trim();

  if (trimmed.length < 15) {
    return {
      isFlagged: true,
      reason: "Insufficient length (< 15 characters). Lacks context for Urban Company experience diagnosis.",
    };
  }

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
    "good service",
    "bad service",
  ];
  if (genericShortPhrases.includes(trimmed.toLowerCase())) {
    return {
      isFlagged: true,
      reason: "Generic sentiment without specific Urban Company service or journey context.",
    };
  }

  return { isFlagged: false };
}

/**
 * Bounded deterministic PII sanitization for public customer feedback.
 * Scrubs emails, 10-digit Indian mobile numbers, booking/order IDs, bounded unit/flat tokens
 * (preserving ordinary words like "kitchen floor" or "block"), and explicit salutation/partner names.
 * Note: Deterministic regex scrubbing only; not a complete NER or legal DPDPA guarantee.
 */
export function sanitizePii(text: string): string {
  if (!text) return "";

  let cleaned = text.normalize("NFKC");

  // 1. Email addresses
  cleaned = cleaned.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    "[EMAIL_REDACTED]"
  );

  // 2. 10-digit Indian phone numbers (+91, 91, 0, or standalone)
  cleaned = cleaned.replace(
    /(?:\+91[-\s]?|91[-\s]?|0)?[6-9]\d{4}[-\s]?\d{5}\b/g,
    "[PHONE_REDACTED]"
  );

  // 3. Urban Company / Order / Booking IDs
  cleaned = cleaned.replace(
    /\b(?:UC|ORD|BKG|BK|TXN|INV)[-\s]?[A-Z0-9]{6,14}\b/g,
    "[ORDER_ID_REDACTED]"
  );

  // 4. Bounded residential unit/flat/tower tokens (avoids stripping "kitchen floor" or "block the pipe")
  cleaned = cleaned.replace(
    /\b(?:[Ff]lat|[Aa]pt|[Aa]partment|[Vv]illa|[Hh]ouse)\s*(?:[Nn]o\.?|#)?\s*[A-Z]?\d{1,5}(?:[-\/][A-Z0-9]{1,4})?\b/g,
    "[UNIT_REDACTED]"
  );
  cleaned = cleaned.replace(
    /\b(?:[Tt]ower|[Bb]lock|[Ss]ector|[Pp]hase)\s+[A-Z0-9]{1,4}\b/g,
    "[UNIT_REDACTED]"
  );

  // 5. Explicit self-identified or partner-attributed names
  cleaned = cleaned.replace(
    /\b(?:my name is|i am|this is)\s+([A-Z][a-z]{2,20}(?:\s+[A-Z][a-z]{2,20})?)\b/gi,
    (match, name) => match.replace(name, "[NAME_REDACTED]")
  );
  cleaned = cleaned.replace(
    /\b(?:technician|beautician|plumber|electrician|cleaner|carpenter)\s+(?:named\s+)?([A-Z][a-z]{2,20})\b/gi,
    (match, name) => match.replace(name, "[PARTNER_NAME_REDACTED]")
  );

  return cleaned;
}
