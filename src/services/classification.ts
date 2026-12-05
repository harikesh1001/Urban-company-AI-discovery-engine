import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/db";
import { ClassificationOutputSchema, type ClassificationOutput } from "@/lib/schemas";

export const CURRENT_CLASSIFICATION_VERSION = "uc-taxonomy-v1.0.0";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_RPM = 20;

export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}
const recentRequestTimestamps: number[] = [];

async function enforceRateLimit(): Promise<void> {
  const now = Date.now();
  const windowStart = now - 60_000;
  while (recentRequestTimestamps.length > 0 && recentRequestTimestamps[0] < windowStart) {
    recentRequestTimestamps.shift();
  }
  if (recentRequestTimestamps.length >= MAX_RPM) {
    const waitMs = recentRequestTimestamps[0] + 60_000 - now + 50;
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
  recentRequestTimestamps.push(Date.now());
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
  options?: { forceReclassify?: boolean }
): Promise<{
  classificationId: string;
  classificationSource: "AI_CANDIDATE" | "DETERMINISTIC_FALLBACK";
  modelIdentifier: string;
  validatedSpanCount: number;
  promptTokens?: number;
  outputTokens?: number;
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

  const record = await prisma.sourceRecord.findUniqueOrThrow({
    where: { id: sourceRecordId },
  });

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configuredModel = getConfiguredGeminiModel();
  let output: ClassificationOutput;
  let classificationSource: "AI_CANDIDATE" | "DETERMINISTIC_FALLBACK" =
    "DETERMINISTIC_FALLBACK";
  let modelName = "deterministic-fallback-v1";
  let latencyMs = 0;
  let promptTokens = 0;
  let outputTokens = 0;
  let apiError: string | undefined;

  if (apiKey) {
    try {
      await enforceRateLimit();
      const started = Date.now();
      const ai = new GoogleGenAI({ apiKey });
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
"""${record.sanitizedContent}"""`;

      const response = await ai.models.generateContent({
        model: configuredModel,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      latencyMs = Date.now() - started;
      const usage = (response as { usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number } }).usageMetadata;
      promptTokens = usage?.promptTokenCount ?? 0;
      outputTokens = usage?.candidatesTokenCount ?? 0;

      const rawJson = response.text ?? "{}";
      const parsed = ClassificationOutputSchema.safeParse(JSON.parse(rawJson));
      if (parsed.success) {
        output = parsed.data;
        classificationSource = "AI_CANDIDATE";
        modelName = configuredModel;
      } else {
        apiError = `Schema validation failed: ${parsed.error.issues[0]?.message ?? "invalid JSON"}`;
        output = deterministicClassify(record.sanitizedContent);
      }
    } catch (err) {
      apiError = err instanceof Error ? err.message.slice(0, 300) : "Gemini API error";
      output = deterministicClassify(record.sanitizedContent);
    }
  } else {
    output = deterministicClassify(record.sanitizedContent);
  }

  const verifiedSpans = extractValidatedSpans(record.sanitizedContent, output.evidenceSpans);

  const created = await prisma.aIClassification.create({
    data: {
      sourceRecordId: record.id,
      classificationSource,
      modelIdentifier: modelName,
      customerRelationshipType: output.customerRelationshipType,
      reportedRepeatBehavior: output.reportedRepeatBehavior,
      epistemicClaimBasis: output.epistemicClaimBasis,
      aspectTagsJson: output.aspectTags,
      rawOutputJson: output,
      uncertaintyFlag: output.uncertaintyFlag,
      confidenceScore: output.confidenceScore,
      reviewStatus:
        classificationSource === "DETERMINISTIC_FALLBACK"
          ? "REQUIRES_HUMAN_REVIEW"
          : "PENDING_REVIEW",
    },
  });

  for (const span of verifiedSpans) {
    await prisma.evidenceSpan.create({
      data: {
        sourceRecordId: record.id,
        classificationId: created.id,
        exactText: span.exactText,
        spanType: span.spanType,
        startOffset: span.startOffset,
        endOffset: span.endOffset,
      },
    });
  }

  await prisma.aIInteractionLog.create({
    data: {
      promptType:
        classificationSource === "DETERMINISTIC_FALLBACK"
          ? "DETERMINISTIC_FALLBACK"
          : "EXTRACTION",
      modelUsed: modelName,
      classificationSource,
      promptVersion: "uc-taxonomy-v1.0.0",
      sanitizedPromptPayload: record.sanitizedContent,
      rawResponsePayload: JSON.stringify(output),
      sourceRecordId: record.id,
      executionTimeMs: latencyMs,
      httpStatus: 200,
    },
  });

  return {
    classificationId: created.id,
    classificationSource,
    modelIdentifier: modelName,
    validatedSpanCount: verifiedSpans.length,
    promptTokens,
    outputTokens,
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
}) {
  const batchSize = Math.min(Math.max(options?.batchSize ?? 100, 1), 250);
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
      avgLatencyMs: 0,
      remainingUnclassified,
      estimatedMinutesAt20Rpm: Math.ceil(remainingUnclassified / MAX_RPM),
    };
  }

  let processedCount = 0;
  let aiCandidateCount = 0;
  let fallbackCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let totalSpansExtracted = 0;
  let totalLatencyMs = 0;
  let totalPromptTokens = 0;
  let totalOutputTokens = 0;
  const failedRecordIds: string[] = [];

  for (const candidate of candidates) {
    try {
      const started = Date.now();
      const res = await classifySourceRecord(candidate.id);
      const elapsed = Date.now() - started;

      if (res.skippedIdempotent) {
        skippedCount += 1;
        continue;
      }
      processedCount += 1;
      totalSpansExtracted += res.validatedSpanCount;
      totalLatencyMs += elapsed;
      totalPromptTokens += "promptTokens" in res ? (res.promptTokens ?? 0) : 0;
      totalOutputTokens += "outputTokens" in res ? (res.outputTokens ?? 0) : 0;
      if (res.classificationSource === "AI_CANDIDATE") {
        aiCandidateCount += 1;
      } else {
        fallbackCount += 1;
      }
    } catch {
      failedCount += 1;
      failedRecordIds.push(candidate.id);
    }
  }

  const remainingUnclassified = Math.max(
    0,
    totalEligible - (alreadyClassifiedCount + processedCount)
  );
  const avgLatencyMs =
    processedCount > 0 ? Math.round(totalLatencyMs / processedCount) : 0;

  return {
    mode: "EXECUTED" as const,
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
    avgLatencyMs,
    remainingUnclassified,
    estimatedMinutesAt20Rpm: Math.ceil(remainingUnclassified / MAX_RPM),
  };
}
