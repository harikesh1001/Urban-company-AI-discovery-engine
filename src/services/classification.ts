import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/db";
import { ClassificationOutputSchema, type ClassificationOutput } from "@/lib/schemas";

const GEMINI_MODEL = "gemini-2.5-flash";
const MAX_RPM = 10;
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

export async function classifySourceRecord(sourceRecordId: string): Promise<{
  classificationId: string;
  classificationSource: "GEMINI_2_5_FLASH" | "DETERMINISTIC_FALLBACK";
  validatedSpanCount: number;
}> {
  const record = await prisma.sourceRecord.findUniqueOrThrow({
    where: { id: sourceRecordId },
  });

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  let output: ClassificationOutput;
  let classificationSource: "GEMINI_2_5_FLASH" | "DETERMINISTIC_FALLBACK" =
    "DETERMINISTIC_FALLBACK";
  let modelName = "deterministic-fallback-v1";
  let latencyMs = 0;

  if (apiKey) {
    try {
      await enforceRateLimit();
      const started = Date.now();
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Classify this Urban Company customer feedback into strict JSON matching the schema. Return ONLY valid JSON.\n\nFeedback:\n"""${record.sanitizedContent}"""`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });
      latencyMs = Date.now() - started;

      const rawJson = response.text ?? "{}";
      const parsed = ClassificationOutputSchema.safeParse(JSON.parse(rawJson));
      if (parsed.success) {
        output = parsed.data;
        classificationSource = "GEMINI_2_5_FLASH";
        modelName = GEMINI_MODEL;
      } else {
        output = deterministicClassify(record.sanitizedContent);
      }
    } catch {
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
    validatedSpanCount: verifiedSpans.length,
  };
}
