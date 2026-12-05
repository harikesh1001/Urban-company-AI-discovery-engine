import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/db";
import { ClassificationOutputSchema, type ClassificationOutput } from "@/lib/schemas";

export const CURRENT_CLASSIFICATION_VERSION = "uc-taxonomy-v1.0.0";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_MAX_RPM = Number(process.env.CLASSIFY_MAX_RPM || 60);

export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

const recentRequestTimestamps: number[] = [];
let rateLimitChain: Promise<void> = Promise.resolve();
let rateLimitCooldownUntil = 0;

function registerRateLimitCooldown(waitMs: number): void {
  const target = Date.now() + waitMs;
  if (target > rateLimitCooldownUntil) {
    rateLimitCooldownUntil = target;
  }
}

async function enforceRateLimit(maxRpm: number = DEFAULT_MAX_RPM): Promise<void> {
  const effectiveRpm = Math.max(1, maxRpm);
  const minSpacingMs = Math.max(200, Math.floor(60_000 / effectiveRpm));
  const runSlot = async () => {
    while (true) {
      const now = Date.now();
      if (rateLimitCooldownUntil > now) {
        await new Promise((resolve) =>
          setTimeout(resolve, rateLimitCooldownUntil - now + 50)
        );
        continue;
      }
      const windowStart = now - 60_000;
      while (
        recentRequestTimestamps.length > 0 &&
        recentRequestTimestamps[0] < windowStart
      ) {
        recentRequestTimestamps.shift();
      }
      const lastTs =
        recentRequestTimestamps.length > 0
          ? recentRequestTimestamps[recentRequestTimestamps.length - 1]
          : 0;
      const spacingWait = lastTs > 0 ? lastTs + minSpacingMs - now : 0;
      if (recentRequestTimestamps.length < effectiveRpm && spacingWait <= 0) {
        recentRequestTimestamps.push(now);
        return;
      }
      const windowWait =
        recentRequestTimestamps.length >= effectiveRpm
          ? recentRequestTimestamps[0] + 60_000 - now + 50
          : 0;
      const waitMs = Math.max(spacingWait, windowWait, 50);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  };
  rateLimitChain = rateLimitChain.then(runSlot, runSlot);
  return rateLimitChain;
}

function isRateLimitOrTransientError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /\b(429|503|502|504|RESOURCE_EXHAUSTED|UNAVAILABLE|ETIMEDOUT|ECONNRESET|rate\s*limit)\b/i.test(
    err.message
  );
}

export interface VerifiedSpanResult {
  exactText: string;
  spanType: ClassificationOutput["evidenceSpans"][number]["spanType"];
  startOffset: number;
  endOffset: number;
}

export function extractValidatedSpans(
  sourceText: string,
  spans: ClassificationOutput["evidenceSpans"]
): VerifiedSpanResult[] {
  const verified: VerifiedSpanResult[] = [];
  for (const span of spans) {
    const idx = sourceText.indexOf(span.exactText);
    if (idx !== -1) {
      verified.push({
        exactText: span.exactText,
        spanType: span.spanType,
        startOffset: idx,
        endOffset: idx + span.exactText.length,
      });
    }
  }
  return verified;
}

export function deterministicClassify(text: string): ClassificationOutput {
  const lower = text.toLowerCase();

  let serviceCategory: ClassificationOutput["aspectTags"][number]["serviceCategory"] =
    "OTHER_OR_UNSPECIFIED";
  if (/\b(ac|air conditioner|geyser|fridge|washing machine|appliance)\b/.test(lower)) {
    serviceCategory = "AC_APPLIANCE";
  } else if (/\b(clean|cleaning|bathroom|kitchen|sofa|carpet)\b/.test(lower)) {
    serviceCategory = "HOME_CLEANING";
  } else if (/\b(salon|hair|facial|waxing|massage|spa|pedicure|manicure)\b/.test(lower)) {
    serviceCategory = "SALON_SPA";
  } else if (/\b(plumber|electrician|carpenter|repair|leak|drill)\b/.test(lower)) {
    serviceCategory = "REPAIR_MAINTENANCE";
  }

  let journeyStage: ClassificationOutput["aspectTags"][number]["journeyStage"] =
    "UNSPECIFIED_OR_AMBIGUOUS";
  if (/\b(book|booking|slot|reschedule|cancel|checkout)\b/.test(lower)) {
    journeyStage = "PRE_BOOKING";
  } else if (/\b(arrived|late|technician|professional|service|rude|demanded|extra)\b/.test(lower)) {
    journeyStage = "FULFILLMENT_DELIVERY";
  } else if (/\b(warranty|refund|support|customer care|complaint)\b/.test(lower)) {
    journeyStage = "POST_SERVICE";
  } else if (/\b(again|rebook|never again|switched|local)\b/.test(lower)) {
    journeyStage = "REBOOKING_INTENT";
  }

  let frictionCategory: ClassificationOutput["aspectTags"][number]["frictionCategory"] =
    "OTHER_UNCATEGORIZED";
  let sentiment: ClassificationOutput["aspectTags"][number]["aspectSentiment"] = "NEUTRAL";

  if (/\b(extra|charge|overcharge|hidden|surcharge|price|expensive|bill)\b/.test(lower)) {
    frictionCategory = "PRICING_SURCHARGES";
    sentiment = "NEGATIVE";
  } else if (/\b(late|delay|delayed|waiting|no show|reschedule)\b/.test(lower)) {
    frictionCategory = "TIMING_DELAYS";
    sentiment = "NEGATIVE";
  } else if (/\b(rude|unprofessional|behaviour|behavior)\b/.test(lower)) {
    frictionCategory = "PROFESSIONAL_CONDUCT";
    sentiment = "NEGATIVE";
  } else if (/\b(warranty|refund|support|ticket)\b/.test(lower)) {
    frictionCategory = "WARRANTY_SUPPORT";
    sentiment = "NEGATIVE";
  } else if (/\b(poor|bad|dirty|incomplete|broken|quality)\b/.test(lower)) {
    frictionCategory = "SERVICE_QUALITY";
    sentiment = "NEGATIVE";
  } else if (/\b(great|good|excellent|awesome|polite|clean|on time)\b/.test(lower)) {
    frictionCategory = "NONE_OR_PRAISE";
    sentiment = "POSITIVE";
  }

  const domainScope: ClassificationOutput["domainScope"] = /\b(urban company|urbancompany|urbanclap|uc)\b/.test(
    lower
  )
    ? "URBAN_COMPANY_SPECIFIC"
    : "BROADER_HOME_SERVICES_CONTEXT";

  const firstSentence = text.split(/[.!?]/)[0]?.trim() || text.slice(0, 120);
  const evidenceSpans: ClassificationOutput["evidenceSpans"] =
    firstSentence.length >= 3
      ? [
          {
            exactText: firstSentence,
            spanType: sentiment === "POSITIVE" ? "PRAISE" : "FRICTION",
          },
        ]
      : [];

  return {
    domainScope,
    customerRelationshipType:
      domainScope === "URBAN_COMPANY_SPECIFIC"
        ? "UC_SERVICE_EXPERIENCE_REPORTED"
        : "GENERAL_HOME_SERVICES_EXPERIENCE",
    reportedRepeatBehavior: /\b(never again|switched|local)\b/.test(lower)
      ? "EXPLICIT_NON_RETURN_REPORTED"
      : /\b(book again|always use|repeat)\b/.test(lower)
        ? "REPEAT_BOOKING_EXPLICITLY_REPORTED"
        : "NO_REPEAT_INFORMATION",
    epistemicClaimBasis: "DIRECT_OBSERVATION",
    aspectTags: [
      {
        serviceCategory,
        journeyStage,
        frictionCategory,
        aspectSentiment: sentiment,
      },
    ],
    evidenceSpans,
    uncertaintyFlag: "FALLBACK_DEGRADED",
    confidenceScore: null,
    explanation:
      "Deterministic rule-based fallback classification (Gemini API unavailable or skipped). Requires human review.",
  };
}

export async function classifySourceRecord(
  sourceRecordId: string,
  options?: {
    forceReclassify?: boolean;
    prefetchedSanitizedContent?: string;
    maxRpm?: number;
  }
): Promise<{
  classificationId: string;
  classificationSource: "AI_CANDIDATE" | "DETERMINISTIC_FALLBACK";
  modelIdentifier: string;
  validatedSpanCount: number;
  promptTokens?: number;
  outputTokens?: number;
  dbWriteTimeMs?: number;
  retryCount?: number;
  rateLimitErrors?: number;
  skippedIdempotent?: boolean;
  apiError?: string;
}> {
  if (!options?.forceReclassify) {
    const existing = await prisma.aIClassification.findFirst({
      where: { sourceRecordId },
      include: { evidenceSpans: true },
      orderBy: { createdAt: "desc" },
    });
    if (existing) {
      return {
        classificationId: existing.id,
        classificationSource:
          existing.classificationSource === "AI_CANDIDATE"
            ? "AI_CANDIDATE"
            : "DETERMINISTIC_FALLBACK",
        modelIdentifier: existing.modelIdentifier,
        validatedSpanCount: existing.evidenceSpans.length,
        skippedIdempotent: true,
      };
    }
  }

  const sanitizedContent =
    options?.prefetchedSanitizedContent ??
    (
      await prisma.sourceRecord.findUniqueOrThrow({
        where: { id: sourceRecordId },
        select: { sanitizedContent: true },
      })
    ).sanitizedContent;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configuredModel = getConfiguredGeminiModel();
  let output: ClassificationOutput = deterministicClassify(sanitizedContent);
  let classificationSource: "AI_CANDIDATE" | "DETERMINISTIC_FALLBACK" =
    "DETERMINISTIC_FALLBACK";
  let modelName = "deterministic-fallback-v1";
  let latencyMs = 0;
  let promptTokens = 0;
  let outputTokens = 0;
  let retryCount = 0;
  let rateLimitErrors = 0;
  let apiError: string | undefined;

  if (apiKey && process.env.NODE_ENV !== "test") {
    const prompt = `Classify this Urban Company customer feedback into strict JSON matching this exact schema. Return ONLY valid JSON.
Rules:
- Do NOT infer demographics unless explicitly stated.
- Do NOT make unsupported causal conclusions or infer repeat/churn from silence.
- Include COUNTEREVIDENCE_CONTEXT or PRAISE spans when positive or competing signals appear.
Schema:
{
  "domainScope": "URBAN_COMPANY_SPECIFIC" | "BROADER_HOME_SERVICES_CONTEXT" | "OUT_OF_SCOPE",
  "customerRelationshipType": "CONFIRMED_UC_CUSTOMER" | "UC_APP_OR_BRAND_MENTION_ONLY" | "UC_SERVICE_EXPERIENCE_REPORTED" | "GENERAL_HOME_SERVICES_EXPERIENCE" | "COMPETITOR_OR_LOCAL_PROVIDER_EXPERIENCE" | "SERVICE_PROFESSIONAL_OR_PARTNER_EXPERIENCE" | "UNCLEAR_RELATIONSHIP",
  "reportedRepeatBehavior": "REPEAT_BOOKING_EXPLICITLY_REPORTED" | "EXPLICIT_NON_RETURN_REPORTED" | "ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED" | "SUBSEQUENT_NEED_REPORTED_PROVIDER_UNKNOWN" | "NO_SUBSEQUENT_NEED_REPORTED" | "NO_REPEAT_INFORMATION" | "AMBIGUOUS_BEHAVIOR",
  "epistemicClaimBasis": "DIRECT_OBSERVATION" | "AI_INTERPRETATION" | "RESEARCHER_INTERPRETATION" | "UNKNOWN",
  "aspectTags": [{
    "serviceCategory": "AC_APPLIANCE" | "HOME_CLEANING" | "SALON_SPA" | "REPAIR_MAINTENANCE" | "MULTI_CATEGORY" | "OTHER_OR_UNSPECIFIED",
    "journeyStage": "DISCOVERY" | "PRE_BOOKING" | "FULFILLMENT_DELIVERY" | "POST_SERVICE" | "REBOOKING_INTENT" | "UNSPECIFIED_OR_AMBIGUOUS",
    "frictionCategory": "SERVICE_QUALITY" | "PRICING_SURCHARGES" | "TIMING_DELAYS" | "PROFESSIONAL_CONDUCT" | "APP_UX" | "WARRANTY_SUPPORT" | "NONE_OR_PRAISE" | "OTHER_UNCATEGORIZED",
    "aspectSentiment": "POSITIVE" | "NEGATIVE" | "NEUTRAL" | "MIXED" | "NOT_EXPRESSED" | "UNCLEAR"
  }],
  "evidenceSpans": [{
    "exactText": "verbatim substring copied character-for-character from Feedback",
    "spanType": "FRICTION" | "PRAISE" | "REPEAT_REPORTED" | "NON_RETURN_REPORTED" | "ALTERNATIVE_PROVIDER" | "WORKAROUND" | "UNMET_NEED" | "COUNTEREVIDENCE_CONTEXT"
  }],
  "uncertaintyFlag": "NONE" | "INSUFFICIENT_EVIDENCE" | "CONTRADICTORY_EVIDENCE" | "AMBIGUOUS_TIMELINE" | "FALLBACK_DEGRADED",
  "confidenceScore": number between 0 and 1,
  "explanation": "concise grounded rationale"
}

Feedback:
"""${sanitizedContent}"""`;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await enforceRateLimit(options?.maxRpm ?? DEFAULT_MAX_RPM);
        const started = Date.now();
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
          model: configuredModel,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        });
        latencyMs = Date.now() - started;
        const usage = (
          response as {
            usageMetadata?: {
              promptTokenCount?: number;
              candidatesTokenCount?: number;
            };
          }
        ).usageMetadata;
        promptTokens = usage?.promptTokenCount ?? 0;
        outputTokens = usage?.candidatesTokenCount ?? 0;

        const rawJson = response.text ?? "{}";
        const parsed = ClassificationOutputSchema.safeParse(JSON.parse(rawJson));
        if (parsed.success) {
          output = parsed.data;
          classificationSource = "AI_CANDIDATE";
          modelName = configuredModel;
          apiError = undefined;
          break;
        }
        apiError = `Schema validation failed: ${parsed.error.issues[0]?.message ?? "invalid JSON"}`;
      } catch (err) {
        apiError =
          err instanceof Error ? err.message.slice(0, 300) : "Gemini API error";
        if (isRateLimitOrTransientError(err)) {
          const isQuota429 =
            apiError.includes("429") || /RESOURCE_EXHAUSTED/i.test(apiError);
          if (isQuota429) {
            rateLimitErrors += 1;
          }
          if (attempt < 3) {
            retryCount += 1;
            const jitter = Math.floor(Math.random() * 1000);
            const backoffMs = isQuota429
              ? 15_000 * attempt + jitter
              : 500 * Math.pow(2, attempt - 1) + jitter;
            if (isQuota429) {
              registerRateLimitCooldown(backoffMs);
            }
            await new Promise((r) => setTimeout(r, backoffMs));
            continue;
          }
        }
        break;
      }
    }
  }

  const verifiedSpans = extractValidatedSpans(sanitizedContent, output.evidenceSpans);

  const dbStarted = Date.now();
  const created = await prisma.$transaction(async (tx) => {
    const cls = await tx.aIClassification.create({
      data: {
        sourceRecordId,
        classificationVersion: CURRENT_CLASSIFICATION_VERSION,
        classificationSource,
        modelIdentifier: modelName,
        customerRelationshipType: output.customerRelationshipType,
        reportedRepeatBehavior: output.reportedRepeatBehavior,
        epistemicClaimBasis: output.epistemicClaimBasis,
        aspectTagsJson: output.aspectTags,
        rawOutputJson: output,
        uncertaintyFlag: output.uncertaintyFlag,
        confidenceScore:
          classificationSource === "DETERMINISTIC_FALLBACK"
            ? null
            : output.confidenceScore,
        reviewStatus:
          classificationSource === "DETERMINISTIC_FALLBACK"
            ? "REQUIRES_HUMAN_REVIEW"
            : "PENDING_REVIEW",
      },
    });

    if (verifiedSpans.length > 0) {
      if (typeof tx.evidenceSpan.createMany === "function") {
        await tx.evidenceSpan.createMany({
          data: verifiedSpans.map((span) => ({
            sourceRecordId,
            classificationId: cls.id,
            exactText: span.exactText,
            spanType: span.spanType,
            startOffset: span.startOffset,
            endOffset: span.endOffset,
          })),
        });
      } else {
        for (const span of verifiedSpans) {
          await tx.evidenceSpan.create({
            data: {
              sourceRecordId,
              classificationId: cls.id,
              exactText: span.exactText,
              spanType: span.spanType,
              startOffset: span.startOffset,
              endOffset: span.endOffset,
            },
          });
        }
      }
    }

    await tx.aIInteractionLog.create({
      data: {
        promptType:
          classificationSource === "DETERMINISTIC_FALLBACK"
            ? "DETERMINISTIC_FALLBACK"
            : "EXTRACTION",
        modelUsed: modelName,
        classificationSource,
        promptVersion: CURRENT_CLASSIFICATION_VERSION,
        sanitizedPromptPayload: sanitizedContent,
        rawResponsePayload: JSON.stringify(output),
        sourceRecordId,
        executionTimeMs: latencyMs,
        httpStatus: apiError ? 502 : 200,
        ...(apiError ? { errorMessage: apiError } : {}),
      },
    });

    return cls;
  }, { maxWait: 10_000, timeout: 20_000 });
  const dbWriteTimeMs = Date.now() - dbStarted;

  return {
    classificationId: created.id,
    classificationSource,
    modelIdentifier: modelName,
    validatedSpanCount: verifiedSpans.length,
    promptTokens,
    outputTokens,
    dbWriteTimeMs,
    retryCount,
    rateLimitErrors,
    ...(apiError ? { apiError } : {}),
  };
}

export async function selectUnclassifiedEligibleRecords(limit = 100) {
  const safeLimit = Math.min(Math.max(limit, 1), 500);
  const candidates = await prisma.sourceRecord.findMany({
    where: {
      provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
      isExcludedFromAnalysis: false,
      isTombstoned: false,
      isDuplicate: false,
      classifications: {
        none: { classificationVersion: CURRENT_CLASSIFICATION_VERSION },
      },
    },
    orderBy: { createdAt: "desc" },
    take: safeLimit * 2,
    select: {
      id: true,
      sanitizedContent: true,
      createdAt: true,
    },
  });

  // Prioritize substantive reviews (>= 40 chars) first
  const substantive = candidates.filter(
    (c) => c.sanitizedContent.trim().length >= 40
  );
  const shorter = candidates.filter(
    (c) => c.sanitizedContent.trim().length < 40
  );
  return [...substantive, ...shorter].slice(0, safeLimit);
}

export async function runClassificationBatch(options?: {
  batchSize?: number;
  dryRun?: boolean;
  concurrency?: number;
  maxRpm?: number;
}) {
  const batchSize = Math.min(Math.max(options?.batchSize ?? 100, 1), 250);
  const concurrency = Math.min(Math.max(options?.concurrency ?? 3, 1), 6);
  const maxRpm = Math.max(1, options?.maxRpm ?? DEFAULT_MAX_RPM);

  const [totalEligible, alreadyClassifiedCount, candidates] = await Promise.all([
    prisma.sourceRecord.count({
      where: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isExcludedFromAnalysis: false,
        isTombstoned: false,
      },
    }),
    prisma.aIClassification.count({
      where: { classificationVersion: CURRENT_CLASSIFICATION_VERSION },
    }),
    selectUnclassifiedEligibleRecords(batchSize),
  ]);

  if (options?.dryRun) {
    const remainingUnclassified = Math.max(
      0,
      totalEligible - alreadyClassifiedCount
    );
    return {
      mode: "DRY_RUN" as const,
      concurrency,
      maxRpm,
      totalEligible,
      alreadyClassifiedCount,
      selectedCandidateCount: candidates.length,
      processedCount: 0,
      aiCandidateCount: 0,
      fallbackCount: 0,
      skippedCount: 0,
      failedCount: 0,
      failedRecordIds: [] as string[],
      totalSpansExtracted: 0,
      totalPromptTokens: 0,
      totalOutputTokens: 0,
      totalDbWriteTimeMs: 0,
      retryCount: 0,
      rateLimitErrors: 0,
      avgLatencyMs: 0,
      p95LatencyMs: 0,
      totalDurationMs: 0,
      recordsPerMinute: 0,
      remainingUnclassified,
      estimatedMinutesAtConfiguredRpm: Math.ceil(remainingUnclassified / maxRpm),
    };
  }

  const batchStartMs = Date.now();
  let nextIdx = 0;
  const inFlightIds = new Set<string>();
  const latencies: number[] = [];

  let processedCount = 0;
  let aiCandidateCount = 0;
  let fallbackCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let totalSpansExtracted = 0;
  let totalLatencyMs = 0;
  let totalPromptTokens = 0;
  let totalOutputTokens = 0;
  let totalDbWriteTimeMs = 0;
  let retryCount = 0;
  let rateLimitErrors = 0;
  const failedRecordIds: string[] = [];

  async function worker() {
    while (true) {
      const idx = nextIdx;
      nextIdx += 1;
      if (idx >= candidates.length) return;

      const candidate = candidates[idx];
      if (inFlightIds.has(candidate.id)) {
        skippedCount += 1;
        continue;
      }
      inFlightIds.add(candidate.id);

      try {
        const started = Date.now();
        const res = await classifySourceRecord(candidate.id, {
          prefetchedSanitizedContent: candidate.sanitizedContent,
          maxRpm,
        });
        const elapsed = Date.now() - started;

        if (res.skippedIdempotent) {
          skippedCount += 1;
          continue;
        }
        processedCount += 1;
        latencies.push(elapsed);
        totalLatencyMs += elapsed;
        totalSpansExtracted += res.validatedSpanCount;
        totalPromptTokens += res.promptTokens ?? 0;
        totalOutputTokens += res.outputTokens ?? 0;
        totalDbWriteTimeMs += res.dbWriteTimeMs ?? 0;
        retryCount += res.retryCount ?? 0;
        rateLimitErrors += res.rateLimitErrors ?? 0;

        if (res.classificationSource === "AI_CANDIDATE") {
          aiCandidateCount += 1;
        } else {
          fallbackCount += 1;
        }
      } catch {
        failedCount += 1;
        failedRecordIds.push(candidate.id);
      } finally {
        inFlightIds.delete(candidate.id);
      }
    }
  }

  const workerCount = Math.min(concurrency, Math.max(1, candidates.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const totalDurationMs = Date.now() - batchStartMs;
  const sortedLatencies = [...latencies].sort((a, b) => a - b);
  const p95Index =
    sortedLatencies.length > 0
      ? Math.min(
          sortedLatencies.length - 1,
          Math.floor(sortedLatencies.length * 0.95)
        )
      : 0;
  const p95LatencyMs =
    sortedLatencies.length > 0 ? sortedLatencies[p95Index] : 0;
  const avgLatencyMs =
    processedCount > 0 ? Math.round(totalLatencyMs / processedCount) : 0;
  const recordsPerMinute =
    totalDurationMs > 0
      ? Number(((processedCount / totalDurationMs) * 60_000).toFixed(2))
      : 0;

  const remainingUnclassified = Math.max(
    0,
    totalEligible - (alreadyClassifiedCount + processedCount)
  );

  return {
    mode: "EXECUTED" as const,
    concurrency,
    maxRpm,
    totalEligible,
    alreadyClassifiedCount,
    selectedCandidateCount: candidates.length,
    processedCount,
    aiCandidateCount,
    fallbackCount,
    skippedCount,
    failedCount,
    failedRecordIds,
    totalSpansExtracted,
    totalPromptTokens,
    totalOutputTokens,
    totalDbWriteTimeMs,
    retryCount,
    rateLimitErrors,
    avgLatencyMs,
    p95LatencyMs,
    totalDurationMs,
    recordsPerMinute,
    remainingUnclassified,
    estimatedMinutesAtConfiguredRpm: Math.ceil(
      remainingUnclassified / Math.max(1, recordsPerMinute || maxRpm)
    ),
  };
}
