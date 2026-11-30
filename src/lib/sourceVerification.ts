/**
 * Source Verification Engine — Decoupled Reachability & Content Verification
 * 
 * In strict adherence to capstone integrity rules:
 * 1. Conflating reachability (HTTP 200 or valid domain) with content verification is prohibited.
 * 2. If automated scrapers receive anti-bot challenges (e.g. Reddit Cloudflare/JS challenge) or HTTP 403,
 *    the system marks the attempt as FAILED_BOT_CHALLENGE / UNVERIFIED, preserving original text.
 * 3. A public post is verified ONLY when the content is extracted and matched, or confirmed by a researcher
 *    with recorded audit notes.
 * 4. External domain taxonomy cleanly separates:
 *    - URL syntax & HTTPS protocol validity
 *    - Platform type identification
 *    - Domain attribution tier (First-Party Ecosystem vs Third-Party Distribution vs Third-Party Community vs Unrecognized External)
 * 5. Syntactically valid HTTPS sources from unrecognized domains are preserved as UNRECOGNIZED_EXTERNAL
 *    and flagged for human review; they are never claimed to be trustworthy or verified without researcher audit.
 */

import { computeContentHash } from "./deduplication";
import { ConcordanceOutcome } from "@/types";

export type VerificationStatus =
  | "VERIFIED"
  | "UNVERIFIED_CANDIDATE"
  | "FAILED_BOT_CHALLENGE"
  | "FAILED_HTTP_ERROR"
  | "FAILED_CONTENT_MISMATCH"
  | "NOT_APPLICABLE";

export type VerificationMethod =
  | "AUTOMATED_FETCH"
  | "RESEARCHER_CONFIRMED"
  | "UNVERIFIED"
  | "RECORD_METADATA";

export type SourcePlatformType =
  | "APP_STORE"
  | "GOOGLE_PLAY"
  | "REDDIT"
  | "TWITTER_X"
  | "YOUTUBE"
  | "FIRST_PARTY_URBAN_COMPANY"
  | "THIRD_PARTY_PUBLIC"
  | "UNKNOWN";

export type DomainAttributionTier =
  | "FIRST_PARTY_ECOSYSTEM"
  | "THIRD_PARTY_DISTRIBUTION"
  | "THIRD_PARTY_COMMUNITY"
  | "UNRECOGNIZED_EXTERNAL";

export interface DomainAttribution {
  tier: DomainAttributionTier;
  isFirstParty: boolean;
  isAuditedPublicPlatform: boolean;
  platform: SourcePlatformType;
  canonicalDomain: string;
  rationale: string;
}

export interface SourceVerificationResult {
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  verificationMethod: VerificationMethod;
  concordanceOutcome?: ConcordanceOutcome;
  url: string;
  domain: string;
  httpStatus?: number;
  reachabilityStatus:
    | "REACHABLE_200"
    | "BLOCKED_BOT_CHALLENGE"
    | "RATE_LIMITED_429"
    | "FORBIDDEN_403"
    | "NOT_FOUND_404"
    | "NETWORK_TIMEOUT"
    | "UNREACHABLE";
  contentMatchStatus: "MATCHED" | "MISMATCHED" | "UNEXTRACTED_BOT_BLOCKED" | "NOT_EVALUATED";
  matchScore: number; // 0.0 to 1.0 based on keyword concordance
  verifiedAt: string;
  contentHash?: string;
  notes: string;
  limitations: string;
  observedExcerpt?: string;
  domainAttribution?: DomainAttribution;
  requiresReview?: boolean;
  reviewStatus?: "FLAGGED_FOR_HUMAN_REVIEW" | "NONE";
}

export interface UrlValidationResult {
  isValid: boolean;
  isHttps: boolean;
  normalizedUrl?: string;
  domain?: string;
  error?: string;
}

/**
 * Identifies the public source platform from domain name.
 */
export function identifySourcePlatform(domain?: string): SourcePlatformType {
  if (!domain) return "UNKNOWN";
  const d = domain.toLowerCase().trim();

  if (d === "apps.apple.com" || d.endsWith(".apple.com")) return "APP_STORE";
  if (d === "play.google.com") return "GOOGLE_PLAY";
  if (d === "reddit.com" || d.endsWith(".reddit.com")) return "REDDIT";
  if (d === "twitter.com" || d === "x.com" || d.endsWith(".twitter.com") || d.endsWith(".x.com")) return "TWITTER_X";
  if (d === "youtube.com" || d.endsWith(".youtube.com") || d === "youtu.be") return "YOUTUBE";
  if (
    d === "urbancompany.com" ||
    d.endsWith(".urbancompany.com") ||
    d === "urbanclap.com" ||
    d.endsWith(".urbanclap.com")
  ) {
    return "FIRST_PARTY_URBAN_COMPANY";
  }
  return "THIRD_PARTY_PUBLIC";
}

/**
 * Categorizes source domains into distinct attribution tiers:
 * - FIRST_PARTY_ECOSYSTEM: Official Urban Company corporate/customer domains.
 * - THIRD_PARTY_DISTRIBUTION: Regulated mobile store channels with verified customer reviews.
 * - THIRD_PARTY_COMMUNITY: Public discussion platforms with consumer feedback.
 * - UNRECOGNIZED_EXTERNAL: Domains outside the audited research boundaries.
 */
export function classifyDomainAttribution(domain?: string): DomainAttribution {
  const platform = identifySourcePlatform(domain);
  const canonicalDomain = domain ? domain.toLowerCase().trim() : "unknown";

  switch (platform) {
    case "FIRST_PARTY_URBAN_COMPANY":
      return {
        tier: "FIRST_PARTY_ECOSYSTEM",
        isFirstParty: true,
        isAuditedPublicPlatform: true,
        platform,
        canonicalDomain,
        rationale: "First-party official Urban Company corporate or consumer portal domain.",
      };
    case "APP_STORE":
    case "GOOGLE_PLAY":
      return {
        tier: "THIRD_PARTY_DISTRIBUTION",
        isFirstParty: false,
        isAuditedPublicPlatform: true,
        platform,
        canonicalDomain,
        rationale: "Regulated third-party mobile application store with public verified customer reviews.",
      };
    case "REDDIT":
    case "TWITTER_X":
    case "YOUTUBE":
      return {
        tier: "THIRD_PARTY_COMMUNITY",
        isFirstParty: false,
        isAuditedPublicPlatform: true,
        platform,
        canonicalDomain,
        rationale: "Unaffiliated third-party public consumer discussion community.",
      };
    case "THIRD_PARTY_PUBLIC":
      return {
        tier: "UNRECOGNIZED_EXTERNAL",
        isFirstParty: false,
        isAuditedPublicPlatform: false,
        platform,
        canonicalDomain,
        rationale: "External public domain outside audited customer feedback distribution channels.",
      };
    default:
      return {
        tier: "UNRECOGNIZED_EXTERNAL",
        isFirstParty: false,
        isAuditedPublicPlatform: false,
        platform: "UNKNOWN",
        canonicalDomain,
        rationale: "Unrecognized or missing domain.",
      };
  }
}

export const TRUSTED_PUBLIC_DOMAINS = [
  "apps.apple.com",
  "play.google.com",
  "reddit.com",
  "www.reddit.com",
  "twitter.com",
  "x.com",
  "youtube.com",
  "www.youtube.com",
  "urbancompany.com",
  "www.urbancompany.com",
  "urbanclap.com",
  "www.urbanclap.com",
];

/**
 * Validates and normalizes source URL syntax and protocol.
 */
export function validateUrl(rawUrl: string): UrlValidationResult {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { isValid: false, isHttps: false, error: "Missing or invalid URL input" };
  }

  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const isHttps = parsed.protocol === "https:";
    if (parsed.protocol !== "http:" && !isHttps) {
      return { isValid: false, isHttps: false, error: "URL protocol must be HTTP or HTTPS" };
    }
    return {
      isValid: true,
      isHttps,
      normalizedUrl: parsed.href,
      domain: parsed.hostname.toLowerCase(),
    };
  } catch {
    return { isValid: false, isHttps: false, error: "Malformed URL syntax" };
  }
}

/**
 * Checks whether an HTTP response body is an anti-bot challenge (e.g. Cloudflare / Reddit JS verification challenge)
 * rather than legitimate discussion content.
 */
export function detectBotChallenge(html: string, httpStatus?: number): boolean {
  if (!html) return false;
  if (httpStatus === 403 || httpStatus === 429) return true;

  const lower = html.toLowerCase();
  const challengeIndicators = [
    "challenge-running",
    "just a moment...",
    "cf-browser-verification",
    "shreddit-js-challenge",
    "document.forms[0]",
    "blocked by network security",
    "please wait while your request is validated",
    "enable javascript and cookies",
  ];

  const hasChallengeText = challengeIndicators.some((ci) => lower.includes(ci));
  const hasSubstantiveContent =
    lower.includes("<article") || lower.includes("shreddit-post") || lower.includes("post-content");

  // If it's a tiny payload (< 15KB) containing script forms or challenge indicators without article content
  return (
    hasChallengeText ||
    (html.length < 15000 && lower.includes("<script") && !hasSubstantiveContent && lower.includes("nonce"))
  );
}

/**
 * Computes word-level token overlap between original feedback and reference text.
 */
export function computeTokenOverlap(textA: string, textB: string): number {
  if (!textA || !textB) return 0;

  const tokenize = (text: string): Set<string> => {
    return new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 3)
    );
  };

  const setA = tokenize(textA);
  const setB = tokenize(textB);

  if (setA.size === 0 || setB.size === 0) return 0;

  let intersectionCount = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      intersectionCount++;
    }
  }

  return Number((intersectionCount / Math.min(setA.size, setB.size)).toFixed(3));
}

/**
 * Verifies a public source URL against original feedback text.
 * Strictly separates Reachability from Content Verification.
 * 
 * Rules:
 * - Invalid URLs return FAILED_HTTP_ERROR / UNREACHABLE.
 * - Inaccessible servers return FAILED_HTTP_ERROR / NETWORK_TIMEOUT or HTTP status.
 * - Anti-bot challenges return FAILED_BOT_CHALLENGE / BLOCKED_BOT_CHALLENGE.
 * - Recognized platforms with matching content return VERIFIED.
 * - Unrecognized external domains with matching content return UNVERIFIED_CANDIDATE
 *   with requiresReview: true and are NEVER claimed to be trustworthy or verified without researcher audit.
 */
export async function verifyPublicSource(
  sourceUrl: string,
  originalText: string,
  fetchOptions?: { timeoutMs?: number }
): Promise<SourceVerificationResult> {
  const validation = validateUrl(sourceUrl);
  const now = new Date().toISOString();

  // 1. URL Syntax & Malformed Check
  if (!validation.isValid || !validation.normalizedUrl || !validation.domain) {
    return {
      isVerified: false,
      verificationStatus: "FAILED_HTTP_ERROR",
      verificationMethod: "UNVERIFIED",
      url: sourceUrl || "",
      domain: "unknown",
      reachabilityStatus: "UNREACHABLE",
      contentMatchStatus: "NOT_EVALUATED",
      matchScore: 0,
      verifiedAt: now,
      notes: `Verification failed: ${validation.error || "Malformed URL"}`,
      limitations: "Source URL could not be parsed as a valid HTTP/HTTPS endpoint.",
      requiresReview: false,
      reviewStatus: "NONE",
    };
  }

  const attribution = classifyDomainAttribution(validation.domain);

  let httpStatus: number | undefined;
  let fetchFailed = false;
  let responseText = "";
  let isTimeout = false;

  const timeoutMs = fetchOptions?.timeoutMs || 4000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(validation.normalizedUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: controller.signal,
    });
    httpStatus = res.status;
    responseText = await res.text();
  } catch (err: unknown) {
    fetchFailed = true;
    isTimeout = (err as Error)?.name === "AbortError";
    httpStatus = isTimeout ? 408 : 0;
  } finally {
    clearTimeout(timeoutId);
  }

  // 2. Evaluate Reachability
  let reachabilityStatus: SourceVerificationResult["reachabilityStatus"] = "UNREACHABLE";
  if (isTimeout) {
    reachabilityStatus = "NETWORK_TIMEOUT";
  } else if (httpStatus === 200) {
    reachabilityStatus = "REACHABLE_200";
  } else if (httpStatus === 403) {
    reachabilityStatus = "FORBIDDEN_403";
  } else if (httpStatus === 429) {
    reachabilityStatus = "RATE_LIMITED_429";
  } else if (httpStatus === 404) {
    reachabilityStatus = "NOT_FOUND_404";
  }

  // 3. Check for Anti-Bot Challenge
  const isChallenge = detectBotChallenge(responseText, httpStatus);

  if (fetchFailed && isTimeout) {
    return {
      isVerified: false,
      verificationStatus: "FAILED_HTTP_ERROR",
      verificationMethod: "UNVERIFIED",
      url: validation.normalizedUrl,
      domain: validation.domain,
      httpStatus: 408,
      reachabilityStatus: "NETWORK_TIMEOUT",
      contentMatchStatus: "NOT_EVALUATED",
      matchScore: 0,
      verifiedAt: now,
      domainAttribution: attribution,
      requiresReview: attribution.tier === "UNRECOGNIZED_EXTERNAL",
      reviewStatus: attribution.tier === "UNRECOGNIZED_EXTERNAL" ? "FLAGGED_FOR_HUMAN_REVIEW" : "NONE",
      notes: `HTTP request timed out after ${timeoutMs}ms. Source server did not respond.`,
      limitations: "Network timeout or strict rate limiting encountered during automated probe.",
    };
  }

  if (isChallenge || httpStatus === 403 || httpStatus === 429) {
    return {
      isVerified: false,
      verificationStatus: "FAILED_BOT_CHALLENGE",
      verificationMethod: "UNVERIFIED",
      url: validation.normalizedUrl,
      domain: validation.domain,
      httpStatus,
      reachabilityStatus: httpStatus === 429 ? "RATE_LIMITED_429" : "BLOCKED_BOT_CHALLENGE",
      contentMatchStatus: "UNEXTRACTED_BOT_BLOCKED",
      matchScore: 0,
      verifiedAt: now,
      domainAttribution: attribution,
      requiresReview: true,
      reviewStatus: "FLAGGED_FOR_HUMAN_REVIEW",
      notes: `Automated access blocked by platform bot protection (HTTP ${httpStatus} / JavaScript Anti-Bot Challenge). URL structure is canonical on ${validation.domain}, but text could not be extracted without interactive browser session.`,
      limitations: `Automated node-fetch restricted by Cloudflare/Platform bot-defense on ${validation.domain}. Requires researcher manual verification or official platform API credentials.`,
    };
  }

  // 4. Content Concordance & Attribution Evaluation
  if (httpStatus === 200 && responseText) {
    const matchScore = computeTokenOverlap(originalText, responseText);
    const contentHash = computeContentHash(responseText);

    if (matchScore >= 0.2) {
      // If domain is an unrecognized external domain:
      // Preserve as UNRECOGNIZED_EXTERNAL candidate, flag for review, but do NOT mark verified!
      if (attribution.tier === "UNRECOGNIZED_EXTERNAL") {
        return {
          isVerified: false,
          verificationStatus: "UNVERIFIED_CANDIDATE",
          verificationMethod: "UNVERIFIED",
          url: validation.normalizedUrl,
          domain: validation.domain,
          httpStatus: 200,
          reachabilityStatus: "REACHABLE_200",
          contentMatchStatus: "MATCHED",
          matchScore,
          verifiedAt: now,
          contentHash,
          domainAttribution: attribution,
          requiresReview: true,
          reviewStatus: "FLAGGED_FOR_HUMAN_REVIEW",
          notes: `URL reachable (HTTP 200) and content concordant (overlap: ${matchScore}), but domain is UNRECOGNIZED_EXTERNAL. Preserved as valid HTTPS candidate and flagged for human review.`,
          limitations: "Unrecognized external domain. Cannot be marked verified by automated probe without explicit researcher confirmation.",
        };
      }

      // Recognized first-party or audited public platform with matching content
      return {
        isVerified: true,
        verificationStatus: "VERIFIED",
        verificationMethod: "AUTOMATED_FETCH",
        url: validation.normalizedUrl,
        domain: validation.domain,
        httpStatus: 200,
        reachabilityStatus: "REACHABLE_200",
        contentMatchStatus: "MATCHED",
        matchScore,
        verifiedAt: now,
        contentHash,
        domainAttribution: attribution,
        requiresReview: false,
        reviewStatus: "NONE",
        notes: `URL reachable (HTTP 200) and content concordance verified (Token overlap: ${matchScore}). Domain verified under ${attribution.tier}.`,
        limitations: "Live web page verified at time of probe; content remains subject to third-party modification or deletion.",
      };
    } else {
      return {
        isVerified: false,
        verificationStatus: "FAILED_CONTENT_MISMATCH",
        verificationMethod: "UNVERIFIED",
        url: validation.normalizedUrl,
        domain: validation.domain,
        httpStatus: 200,
        reachabilityStatus: "REACHABLE_200",
        contentMatchStatus: "MISMATCHED",
        matchScore,
        verifiedAt: now,
        domainAttribution: attribution,
        requiresReview: attribution.tier === "UNRECOGNIZED_EXTERNAL",
        reviewStatus: attribution.tier === "UNRECOGNIZED_EXTERNAL" ? "FLAGGED_FOR_HUMAN_REVIEW" : "NONE",
        notes: `Page reached (HTTP 200) but content concordance is low (${matchScore}). Stated quote not found in returned page text.`,
        limitations: "Page content may have been updated, edited by author, or redirected to an index page.",
      };
    }
  }

  return {
    isVerified: false,
    verificationStatus: "FAILED_HTTP_ERROR",
    verificationMethod: "UNVERIFIED",
    url: validation.normalizedUrl,
    domain: validation.domain,
    httpStatus: httpStatus || 0,
    reachabilityStatus,
    contentMatchStatus: "NOT_EVALUATED",
    matchScore: 0,
    verifiedAt: now,
    domainAttribution: attribution,
    requiresReview: attribution.tier === "UNRECOGNIZED_EXTERNAL",
    reviewStatus: attribution.tier === "UNRECOGNIZED_EXTERNAL" ? "FLAGGED_FOR_HUMAN_REVIEW" : "NONE",
    notes: `Failed to retrieve content (HTTP ${httpStatus || "Unknown"}).`,
    limitations: "Target endpoint returned non-200 HTTP status code.",
  };
}

export interface ConcordanceEvaluationResult {
  outcome: ConcordanceOutcome;
  similarity: number;
  notes: string;
  omittedText?: string;
}

/**
 * Evaluates semantic and literal concordance between original customer feedback
 * and live source text.
 */
export function evaluateContentConcordance(params: {
  storedText: string;
  liveBody: string;
  liveTitle?: string;
  isInaccessible?: boolean;
  isNotFound?: boolean;
}): ConcordanceEvaluationResult {
  if (params.isNotFound) {
    return {
      outcome: "NOT_FOUND",
      similarity: 0,
      notes: "Source content cannot be located at the cited URL (HTTP 404 or page deleted).",
    };
  }

  if (params.isInaccessible || (!params.liveBody && !params.liveTitle)) {
    return {
      outcome: "INACCESSIBLE",
      similarity: 0,
      notes: "Source content cannot be checked due to platform bot protection or network block.",
    };
  }

  const cleanStored = params.storedText.trim().replace(/\s+/g, " ");
  const cleanBody = (params.liveBody || "").trim().replace(/\s+/g, " ");
  const cleanTitle = (params.liveTitle || "").trim().replace(/\s+/g, " ");
  const combinedWithDot = cleanTitle ? `${cleanTitle}. ${cleanBody}`.trim() : cleanBody;
  const combinedWithSpace = cleanTitle ? `${cleanTitle} ${cleanBody}`.trim() : cleanBody;

  // 1. Exact Match check
  if (cleanStored === cleanBody) {
    return {
      outcome: "EXACT_MATCH",
      similarity: 1.0,
      notes: "Stored verbatim excerpt matches live post body character-for-character.",
    };
  }
  if (cleanStored === combinedWithDot || cleanStored === combinedWithSpace) {
    return {
      outcome: "EXACT_MATCH",
      similarity: 1.0,
      notes: "Stored verbatim excerpt matches live post title and body character-for-character.",
    };
  }

  // 2. Partial Match check (stored is a substring of live body or title+body)
  if (cleanBody.includes(cleanStored)) {
    const omittedChars = cleanBody.replace(cleanStored, "").trim();
    return {
      outcome: "PARTIAL_MATCH",
      similarity: Number((cleanStored.length / Math.max(cleanBody.length, 1)).toFixed(3)),
      omittedText: omittedChars.slice(0, 300) + (omittedChars.length > 300 ? "..." : ""),
      notes: `Stored text is a faithful shortened excerpt; omitted ${cleanBody.length - cleanStored.length} characters from live post.`,
    };
  }

  if (combinedWithDot.includes(cleanStored) || combinedWithSpace.includes(cleanStored)) {
    const omittedChars = combinedWithDot.replace(cleanStored, "").trim();
    return {
      outcome: "PARTIAL_MATCH",
      similarity: Number((cleanStored.length / Math.max(combinedWithDot.length, 1)).toFixed(3)),
      omittedText: omittedChars.slice(0, 300) + (omittedChars.length > 300 ? "..." : ""),
      notes: `Stored text is a faithful shortened excerpt of title and body; omitted ${combinedWithDot.length - cleanStored.length} characters.`,
    };
  }

  if (cleanStored.includes(cleanBody) && cleanBody.length > 0) {
    const extraChars = cleanStored.replace(cleanBody, "").trim();
    return {
      outcome: "PARTIAL_MATCH",
      similarity: Number((cleanBody.length / Math.max(cleanStored.length, 1)).toFixed(3)),
      omittedText: extraChars.slice(0, 300) + (extraChars.length > 300 ? "..." : ""),
      notes: `Stored text contains the full live post body plus ${extraChars.length} characters of appended title/lead-in text.`,
    };
  }

  // Check normalized punctuation/whitespace
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
  const normStored = normalize(cleanStored);
  const normBody = normalize(cleanBody);
  const normCombined = normalize(combinedWithDot);

  if (normStored === normBody || normStored === normCombined) {
    return {
      outcome: "EXACT_MATCH",
      similarity: 1.0,
      notes: "Stored excerpt matches live source character-for-character ignoring harmless punctuation and whitespace variations.",
    };
  }

  if (normBody.includes(normStored) || normCombined.includes(normStored)) {
    return {
      outcome: "PARTIAL_MATCH",
      similarity: Number((normStored.length / Math.max(normBody.length, normCombined.length, 1)).toFixed(3)),
      notes: "Stored excerpt is a faithful excerpt matching the source ignoring minor punctuation differences.",
    };
  }

  // 3. Paraphrase vs Mismatch via token overlap
  const tokensStored = new Set(normStored.split(" ").filter((t) => t.length > 2));
  const tokensLive = new Set(normCombined.split(" ").filter((t) => t.length > 2));

  let common = 0;
  for (const t of tokensStored) {
    if (tokensLive.has(t)) common++;
  }

  const jaccard = tokensStored.size > 0 ? common / Math.max(tokensStored.size, 1) : 0;

  if (jaccard >= 0.65) {
    return {
      outcome: "PARAPHRASE",
      similarity: Number(jaccard.toFixed(3)),
      notes: `Wording is not verbatim but accurately summarizes the source (token overlap: ${(jaccard * 100).toFixed(0)}%).`,
    };
  }

  return {
    outcome: "MISMATCH",
    similarity: Number(jaccard.toFixed(3)),
    notes: `Stored text is materially different from the live post (token overlap: ${(jaccard * 100).toFixed(0)}%). Contains fabricated or substituted wording.`,
  };
}

/**
 * Creates a verified audit record when a human researcher manually verifies
 * content concordance against a live public discussion URL.
 */
export function createResearcherVerification(params: {
  url: string;
  originalText: string;
  researcherName: string;
  notes: string;
  concordanceOutcome?: ConcordanceOutcome;
  concordanceNotes?: string;
}): SourceVerificationResult {
  const validation = validateUrl(params.url);
  const now = new Date().toISOString();
  const attribution = classifyDomainAttribution(validation.domain);

  return {
    isVerified: true,
    verificationStatus: "VERIFIED",
    verificationMethod: "RESEARCHER_CONFIRMED",
    concordanceOutcome: params.concordanceOutcome || "EXACT_MATCH",
    url: validation.normalizedUrl || params.url,
    domain: validation.domain || "unknown",
    reachabilityStatus: "REACHABLE_200",
    contentMatchStatus: "MATCHED",
    matchScore: 1.0,
    verifiedAt: now,
    domainAttribution: attribution,
    requiresReview: attribution.tier === "UNRECOGNIZED_EXTERNAL",
    reviewStatus: attribution.tier === "UNRECOGNIZED_EXTERNAL" ? "FLAGGED_FOR_HUMAN_REVIEW" : "NONE",
    notes: `Manual audit verified by researcher ${params.researcherName}. ${params.notes}`,
    limitations: "Researcher manual verification grounded in public primary source observation.",
  };
}
