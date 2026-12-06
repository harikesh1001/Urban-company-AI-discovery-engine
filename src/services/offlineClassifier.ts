import { prisma } from "@/lib/db";
import { type ClassificationOutput } from "@/lib/schemas";
import {
  CURRENT_CLASSIFICATION_VERSION,
  extractValidatedSpans,
} from "@/services/classification";

export const OFFLINE_CLASSIFIER_NAME = "uc-offline-heuristic-engine";
export const OFFLINE_CLASSIFIER_VERSION = "offline-heuristic-v2.2.0";
export const OFFLINE_CLASSIFICATION_SOURCE = "OFFLINE_HEURISTIC" as const;

type AspectTag = ClassificationOutput["aspectTags"][number];
type SpanInput = ClassificationOutput["evidenceSpans"][number];

export interface OfflineHeuristicMetadata {
  classifierName: string;
  classifierVersion: string;
  processingMode: "OFFLINE_ZERO_COST_DETERMINISTIC";
  provenance: "OFFLINE_HEURISTIC";
  matchedRules: string[];
  severity: "HIGH" | "MEDIUM" | "LOW" | "UNSPECIFIED";
  resolutionStatus: "RESOLVED" | "UNRESOLVED" | "PARTIALLY_RESOLVED" | "UNSPECIFIED";
}

export interface OfflineClassificationResult {
  output: ClassificationOutput;
  metadata: OfflineHeuristicMetadata;
}

const SERVICE_RULES: Array<{
  category: AspectTag["serviceCategory"];
  pattern: RegExp;
  rule: string;
}> = [
  {
    category: "AC_APPLIANCE",
    pattern:
      /\b(ac|air conditioner|split ac|window ac|geyser|fridge|refrigerator|washing machine|microwave|ro|water purifier|chimney|appliance|gas refill|jet pump|pcb)\b/i,
    rule: "service:ac_appliance",
  },
  {
    category: "HOME_CLEANING",
    pattern:
      /\b(clean|cleaning|deep clean|bathroom|kitchen|sofa|carpet|pest control|cockroach|termite|housekeeping|sanitiz\w*|mop|grout|full home)\b/i,
    rule: "service:home_cleaning",
  },
  {
    category: "SALON_SPA",
    pattern:
      /\b(salon|haircut|hair\s?spa|facial|waxing|massage|spa|pedicure|manicure|grooming|beautician|therapist|threading|beard)\b/i,
    rule: "service:salon_spa",
  },
  {
    category: "REPAIR_MAINTENANCE",
    pattern:
      /\b(plumber|plumbing|electrician|electrical|carpenter|carpentry|repair|leak|tap|pipe|switch|wiring|drill|paint|painting|lock)\b/i,
    rule: "service:repair_maintenance",
  },
];

const STAGE_RULES: Array<{
  stage: AspectTag["journeyStage"];
  pattern: RegExp;
  rule: string;
}> = [
  {
    stage: "DISCOVERY",
    pattern: /\b(search|browse|looking for|price list|rate card|reviews|compare)\b/i,
    rule: "stage:discovery",
  },
  {
    stage: "PRE_BOOKING",
    pattern:
      /\b(book|booking|slot|reschedul\w*|cancel\w*|checkout|otp|appointment|schedule\w*)\b/i,
    rule: "stage:pre_booking",
  },
  {
    stage: "FULFILLMENT_DELIVERY",
    pattern:
      /\b(arrived|late|delay\w*|technician|partner|professional|beautician|therapist|plumber|electrician|service|rude|demanded|cleaned|repaired|work)\b/i,
    rule: "stage:fulfillment_delivery",
  },
  {
    stage: "POST_SERVICE",
    pattern:
      /\b(warranty|refund|support|customer care|complaint|ticket|resolution|callback|follow[\s-]?up|broken again|stopped working)\b/i,
    rule: "stage:post_service",
  },
  {
    stage: "REBOOKING_INTENT",
    pattern:
      /\b(never again|book again|rebook|switched|local|always use|repeat|next time|uninstall\w*)\b/i,
    rule: "stage:rebooking_intent",
  },
];

const FRICTION_RULES: Array<{
  friction: AspectTag["frictionCategory"];
  sentiment: AspectTag["aspectSentiment"];
  pattern: RegExp;
  rule: string;
}> = [
  {
    friction: "PRICING_SURCHARGES",
    sentiment: "NEGATIVE",
    pattern:
      /\b(extra charge\w*|over\s?charg\w*|hidden|surcharge|spare part\w*|expensive|costly|demanded extra|inflated bill|unnecessary parts|looted|extra money|extra commission|discount not|double charge|scam|fraud|quoted\s+\d+)\b/i,
    rule: "friction:pricing_surcharges",
  },
  {
    friction: "TIMING_DELAYS",
    sentiment: "NEGATIVE",
    pattern:
      /\b(late|delay|delayed|waiting|no[\s-]?show|didn'?t turn up|last[\s-]?minute cancel\w*|hours late|rescheduled|unreliable|cancelled)\b/i,
    rule: "friction:timing_delays",
  },
  {
    friction: "PROFESSIONAL_CONDUCT",
    sentiment: "NEGATIVE",
    pattern:
      /\b(rude|unprofessional|behaviour|behavior|argued|misbehav\w*|impolite|attitude|arrogant|mislead\w*|defraud)\b/i,
    rule: "friction:professional_conduct",
  },
  {
    friction: "APP_UX",
    sentiment: "NEGATIVE",
    pattern:
      /\b(app crash\w*|bug\w*|glitch\w*|chatbot|bot loop\w*|payment fail\w*|payment gateway|unable to login|otp issue|frozen|lack of humans)\b/i,
    rule: "friction:app_ux",
  },
  {
    friction: "WARRANTY_SUPPORT",
    sentiment: "NEGATIVE",
    pattern:
      /\b(warranty|refund|customer care|support|ticket|no response|unresolved|denied|ignored|claim rejected|no direct contact|zero customer support|no return|no refund|leakage)\b/i,
    rule: "friction:warranty_support",
  },
  {
    friction: "SERVICE_QUALITY",
    sentiment: "NEGATIVE",
    pattern:
      /\b(poor|bad|dirty|incomplete|broken|damag\w*|worst|waste|horrible|pathetic|leaking|didn'?t fix|not working|missed|rush\w*|messy|faulty|partial install\w*|inexperienced)\b/i,
    rule: "friction:service_quality",
  },
];

const POSITIVE_PATTERN =
  /\b(great|good|excellent|awesome|polite|neat|clean|on time|punctual|professional|helpful|satisfied|happy|smooth|best|recommend|thank\w*|courteous|hygienic|transparent)\b/i;

const NEGATED_POSITIVE_PATTERN =
  /\b(?:not|no|never|hardly|barely|neither|nor|wasn'?t|weren'?t|isn'?t|aren'?t|didn'?t|don'?t|doesn'?t|wouldn'?t|couldn'?t|shouldn'?t|won'?t|not at all)\s+(?:\w+\s+){0,2}(?:great|good|excellent|awesome|polite|neat|clean|on time|punctual|professional|helpful|satisfied|happy|smooth|best|recommend|courteous|hygienic|transparent|worth)\b|\b(?:good for nothing|far from (?:good|great|satisfied|professional|helpful)|nothing (?:good|great|helpful|professional))\b/gi;

const NEGATED_NEGATIVE_PATTERN =
  /\b(?:no|not|never|zero|without)\s+(?:\w+\s+){0,2}(?:complaint\w*|issue\w*|problem\w*|delay\w*|late|rude|damag\w*|extra charge\w*|hidden|bad|poor|disappoint\w*)\b/gi;

function splitVerbatimClauses(text: string): string[] {
  const sentences = text.match(/[^.!?\n]+(?:[.!?]+|$)/g);
  if (!sentences) return text.trim() ? [text.trim()] : [];
  const clauses: string[] = [];
  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (sentence.length < 3) continue;
    const parts = sentence.split(/\s*(?:,\s*(?:but|however|although|yet|though)|;\s*(?:however|but|yet)|\b(?:however|although)\b)\s*/i);
    const validParts = parts.map((p) => p.trim()).filter((p) => p.length >= 6);
    if (
      validParts.length > 1 &&
      validParts.every((p) => text.indexOf(p) !== -1)
    ) {
      clauses.push(...validParts);
    } else {
      clauses.push(sentence);
    }
  }
  return clauses;
}

export function classifyOfflineHeuristic(text: string): OfflineClassificationResult {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const matchedRules: string[] = [];

  if (trimmed.length < 12) {
    return {
      output: {
        domainScope: /\b(urban company|urbancompany|urbanclap|uc)\b/i.test(lower)
          ? "URBAN_COMPANY_SPECIFIC"
          : "BROADER_HOME_SERVICES_CONTEXT",
        customerRelationshipType: "UNCLEAR_RELATIONSHIP",
        reportedRepeatBehavior: "NO_REPEAT_INFORMATION",
        epistemicClaimBasis: "UNKNOWN",
        aspectTags: [
          {
            serviceCategory: "OTHER_OR_UNSPECIFIED",
            journeyStage: "UNSPECIFIED_OR_AMBIGUOUS",
            frictionCategory: "OTHER_UNCATEGORIZED",
            aspectSentiment: "NOT_EXPRESSED",
          },
        ],
        evidenceSpans:
          trimmed.length >= 3
            ? [{ exactText: trimmed, spanType: "COUNTEREVIDENCE_CONTEXT" }]
            : [],
        uncertaintyFlag: "INSUFFICIENT_EVIDENCE",
        confidenceScore: null,
        explanation:
          "Offline deterministic heuristic abstained: input text too short for grounded classification.",
      },
      metadata: {
        classifierName: OFFLINE_CLASSIFIER_NAME,
        classifierVersion: OFFLINE_CLASSIFIER_VERSION,
        processingMode: "OFFLINE_ZERO_COST_DETERMINISTIC",
        provenance: OFFLINE_CLASSIFICATION_SOURCE,
        matchedRules: ["abstain:insufficient_length"],
        severity: "UNSPECIFIED",
        resolutionStatus: "UNSPECIFIED",
      },
    };
  }

  const matchedServices = SERVICE_RULES.filter((r) => r.pattern.test(lower));
  for (const s of matchedServices) matchedRules.push(s.rule);

  const matchedStages = STAGE_RULES.filter((r) => r.pattern.test(lower));
  for (const st of matchedStages) matchedRules.push(st.rule);

  const clauses = splitVerbatimClauses(trimmed);
  const aspectTags: AspectTag[] = [];
  const evidenceSpans: SpanInput[] = [];
  const seenSpans = new Set<string>();

  const pushSpan = (exactText: string, spanType: SpanInput["spanType"]) => {
    if (exactText.length < 3 || seenSpans.has(exactText)) return;
    if (trimmed.indexOf(exactText) === -1) return;
    seenSpans.add(exactText);
    evidenceSpans.push({ exactText, spanType });
  };

  let hasNegative = false;
  let hasPositive = false;

  for (const clause of clauses) {
    const cLower = clause.toLowerCase();
    const clauseService =
      SERVICE_RULES.find((r) => r.pattern.test(cLower))?.category ??
      (matchedServices.length > 1
        ? "MULTI_CATEGORY"
        : matchedServices[0]?.category ?? "OTHER_OR_UNSPECIFIED");
    const clauseStage =
      STAGE_RULES.find((r) => r.pattern.test(cLower))?.stage ??
      matchedStages[0]?.stage ??
      "UNSPECIFIED_OR_AMBIGUOUS";

    const rawClauseFrictions = FRICTION_RULES.filter((r) => r.pattern.test(cLower));
    const hasNegatedNegative = NEGATED_NEGATIVE_PATTERN.test(cLower);
    const clauseFrictions = hasNegatedNegative
      ? rawClauseFrictions.filter((r) => {
          // Only suppress a friction match if the negative keyword is itself inside the negated-negative phrase
          const stripped = cLower.replace(NEGATED_NEGATIVE_PATTERN, " ");
          return r.pattern.test(stripped);
        })
      : rawClauseFrictions;

    const hasNegatedPositive = NEGATED_POSITIVE_PATTERN.test(cLower);
    const strippedForPositive = hasNegatedPositive
      ? cLower.replace(NEGATED_POSITIVE_PATTERN, " ")
      : cLower;
    const clausePositive = POSITIVE_PATTERN.test(strippedForPositive);

    if (hasNegatedPositive && clauseFrictions.length === 0) {
      const conductNegated = /\b(?:polite|professional|courteous|helpful)\b/i.test(
        cLower.match(NEGATED_POSITIVE_PATTERN)?.[0] ?? ""
      );
      clauseFrictions.push({
        friction: conductNegated ? "PROFESSIONAL_CONDUCT" : "SERVICE_QUALITY",
        sentiment: "NEGATIVE",
        pattern: NEGATED_POSITIVE_PATTERN,
        rule: conductNegated
          ? "negated_positive:professional_conduct"
          : "negated_positive:service_quality",
      });
    }

    if (clauseFrictions.length > 0) {
      hasNegative = true;
      for (const fr of clauseFrictions) {
        matchedRules.push(fr.rule);
        aspectTags.push({
          serviceCategory: clauseService,
          journeyStage: clauseStage,
          frictionCategory: fr.friction,
          aspectSentiment: clausePositive ? "MIXED" : "NEGATIVE",
        });
      }
      pushSpan(clause, "FRICTION");
    }

    if (clausePositive && clauseFrictions.length === 0) {
      hasPositive = true;
      matchedRules.push("signal:positive_praise");
      aspectTags.push({
        serviceCategory: clauseService,
        journeyStage: clauseStage,
        frictionCategory: "NONE_OR_PRAISE",
        aspectSentiment: "POSITIVE",
      });
      pushSpan(clause, hasNegative ? "COUNTEREVIDENCE_CONTEXT" : "PRAISE");
    }

    if (/\b(never again|won'?t book again|uninstalled|last time)\b/i.test(cLower)) {
      pushSpan(clause, "NON_RETURN_REPORTED");
    } else if (/\b(book again|always use|repeat customer|regularly book)\b/i.test(cLower)) {
      pushSpan(clause, "REPEAT_REPORTED");
    } else if (/\b(switched to|local technician|local plumber|another app)\b/i.test(cLower)) {
      pushSpan(clause, "ALTERNATIVE_PROVIDER");
    }
  }

  // Fallback when text has >= 12 chars but no explicit friction or praise keywords matched
  if (aspectTags.length === 0) {
    const fallbackService =
      matchedServices.length > 1
        ? "MULTI_CATEGORY"
        : matchedServices[0]?.category ?? "OTHER_OR_UNSPECIFIED";
    const fallbackStage = matchedStages[0]?.stage ?? "UNSPECIFIED_OR_AMBIGUOUS";
    const isNeutralSignal =
      /\b(okay|ok|average|fine|decent|normal)\b/i.test(lower) ||
      NEGATED_NEGATIVE_PATTERN.test(lower);
    if (isNeutralSignal) matchedRules.push("signal:neutral");
    else matchedRules.push("abstain:no_explicit_signal");

    aspectTags.push({
      serviceCategory: fallbackService,
      journeyStage: fallbackStage,
      frictionCategory: "OTHER_UNCATEGORIZED",
      aspectSentiment: isNeutralSignal ? "NEUTRAL" : "NOT_EXPRESSED",
    });
    if (clauses[0]) {
      pushSpan(clauses[0], "COUNTEREVIDENCE_CONTEXT");
    }
  }

  // Deduplicate identical aspectTags
  const dedupedTags: AspectTag[] = [];
  const seenTagKeys = new Set<string>();
  for (const tag of aspectTags) {
    const key = `${tag.serviceCategory}|${tag.journeyStage}|${tag.frictionCategory}|${tag.aspectSentiment}`;
    if (!seenTagKeys.has(key)) {
      seenTagKeys.add(key);
      dedupedTags.push(tag);
    }
  }

  const domainScope: ClassificationOutput["domainScope"] =
    /\b(urban company|urbancompany|urbanclap|uc)\b/i.test(lower)
      ? "URBAN_COMPANY_SPECIFIC"
      : "BROADER_HOME_SERVICES_CONTEXT";

  let reportedRepeatBehavior: ClassificationOutput["reportedRepeatBehavior"] =
    "NO_REPEAT_INFORMATION";
  if (/\b(switched to|local technician|local plumber|local electrician|another app)\b/i.test(lower)) {
    reportedRepeatBehavior = "ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED";
    matchedRules.push("repeat:alternative_provider");
  } else if (/\b(never again|won'?t book again|uninstalled|last time)\b/i.test(lower)) {
    reportedRepeatBehavior = "EXPLICIT_NON_RETURN_REPORTED";
    matchedRules.push("repeat:non_return");
  } else if (/\b(book again|always use|repeat customer|regularly book|every month)\b/i.test(lower)) {
    reportedRepeatBehavior = "REPEAT_BOOKING_EXPLICITLY_REPORTED";
    matchedRules.push("repeat:explicit_repeat");
  }

  let severity: OfflineHeuristicMetadata["severity"] = "UNSPECIFIED";
  if (/\b(scam|fraud|damaged|broken|never again|worst|pathetic|unsafe)\b/i.test(lower)) {
    severity = "HIGH";
  } else if (hasNegative) {
    severity = "MEDIUM";
  } else if (hasPositive) {
    severity = "LOW";
  }

  let resolutionStatus: OfflineHeuristicMetadata["resolutionStatus"] = "UNSPECIFIED";
  if (/\b(refund received|issue resolved|resolved quickly|fixed it)\b/i.test(lower)) {
    resolutionStatus = "RESOLVED";
  } else if (/\b(no response|unresolved|refused refund|still waiting|ignored)\b/i.test(lower)) {
    resolutionStatus = "UNRESOLVED";
  } else if (hasNegative && hasPositive) {
    resolutionStatus = "PARTIALLY_RESOLVED";
  }

  const uncertaintyFlag: ClassificationOutput["uncertaintyFlag"] =
    hasNegative && hasPositive
      ? "CONTRADICTORY_EVIDENCE"
      : !hasNegative && !hasPositive && dedupedTags[0]?.aspectSentiment === "NOT_EXPRESSED"
        ? "INSUFFICIENT_EVIDENCE"
        : "NONE";

  const epistemicClaimBasis: ClassificationOutput["epistemicClaimBasis"] =
    uncertaintyFlag === "INSUFFICIENT_EVIDENCE" ? "UNKNOWN" : "DIRECT_OBSERVATION";

  return {
    output: {
      domainScope,
      customerRelationshipType:
        domainScope === "URBAN_COMPANY_SPECIFIC"
          ? "UC_SERVICE_EXPERIENCE_REPORTED"
          : "GENERAL_HOME_SERVICES_EXPERIENCE",
      reportedRepeatBehavior,
      epistemicClaimBasis,
      aspectTags: dedupedTags,
      evidenceSpans: evidenceSpans.slice(0, 6),
      uncertaintyFlag,
      confidenceScore: null,
      explanation: `Offline deterministic heuristic (${OFFLINE_CLASSIFIER_VERSION}; zero-cost rule engine). Matched ${dedupedTags.length} aspect tag(s) and ${evidenceSpans.slice(0, 6).length} verbatim span(s).`,
    },
    metadata: {
      classifierName: OFFLINE_CLASSIFIER_NAME,
      classifierVersion: OFFLINE_CLASSIFIER_VERSION,
      processingMode: "OFFLINE_ZERO_COST_DETERMINISTIC",
      provenance: OFFLINE_CLASSIFICATION_SOURCE,
      matchedRules: Array.from(new Set(matchedRules)),
      severity,
      resolutionStatus,
    },
  };
}

export async function runOfflineHeuristicBatch(options?: {
  batchSize?: number;
  dryRun?: boolean;
  concurrency?: number;
}) {
  const batchSize = Math.min(Math.max(options?.batchSize ?? 250, 1), 1000);
  const concurrency = Math.min(Math.max(options?.concurrency ?? 8, 1), 12);
  const startedAt = Date.now();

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
    prisma.sourceRecord.findMany({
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
      take: batchSize,
      select: {
        id: true,
        sanitizedContent: true,
      },
    }),
  ]);

  if (options?.dryRun) {
    return {
      mode: "DRY_RUN" as const,
      classifierName: OFFLINE_CLASSIFIER_NAME,
      classifierVersion: OFFLINE_CLASSIFIER_VERSION,
      classificationSource: OFFLINE_CLASSIFICATION_SOURCE,
      totalEligible,
      alreadyClassifiedCount,
      selectedCandidateCount: candidates.length,
      processedCount: 0,
      totalSpansExtracted: 0,
      failedCount: 0,
      failedRecordIds: [] as string[],
      remainingUnclassified: Math.max(0, totalEligible - alreadyClassifiedCount),
      durationMs: Date.now() - startedAt,
    };
  }

  let processedCount = 0;
  let totalSpansExtracted = 0;
  let skippedCount = 0;
  const failedRecordIds: string[] = [];
  const inFlightIds = new Set<string>();
  let nextIdx = 0;

  const worker = async () => {
    while (true) {
      const idx = nextIdx++;
      if (idx >= candidates.length) return;
      const rec = candidates[idx];
      if (inFlightIds.has(rec.id)) {
        skippedCount += 1;
        continue;
      }
      inFlightIds.add(rec.id);

      try {
        const { output, metadata } = classifyOfflineHeuristic(rec.sanitizedContent);
        const verifiedSpans = extractValidatedSpans(
          rec.sanitizedContent,
          output.evidenceSpans
        );

        await prisma.$transaction(
          async (tx) => {
            const cls = await tx.aIClassification.create({
              data: {
                sourceRecordId: rec.id,
                classificationVersion: CURRENT_CLASSIFICATION_VERSION,
                classificationSource: OFFLINE_CLASSIFICATION_SOURCE,
                modelIdentifier: OFFLINE_CLASSIFIER_VERSION,
                customerRelationshipType: output.customerRelationshipType,
                reportedRepeatBehavior: output.reportedRepeatBehavior,
                epistemicClaimBasis: output.epistemicClaimBasis,
                aspectTagsJson: output.aspectTags,
                rawOutputJson: JSON.parse(
                  JSON.stringify({ ...output, offlineMetadata: metadata })
                ),
                uncertaintyFlag: output.uncertaintyFlag,
                confidenceScore: null,
                reviewStatus: "REQUIRES_HUMAN_REVIEW",
              },
            });

            if (verifiedSpans.length > 0) {
              if (typeof tx.evidenceSpan.createMany === "function") {
                await tx.evidenceSpan.createMany({
                  data: verifiedSpans.map((span) => ({
                    sourceRecordId: rec.id,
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
                      sourceRecordId: rec.id,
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
                promptType: "OFFLINE_HEURISTIC",
                modelUsed: OFFLINE_CLASSIFIER_VERSION,
                classificationSource: OFFLINE_CLASSIFICATION_SOURCE,
                promptVersion: CURRENT_CLASSIFICATION_VERSION,
                sanitizedPromptPayload: rec.sanitizedContent,
                rawResponsePayload: JSON.stringify({ output, offlineMetadata: metadata }),
                sourceRecordId: rec.id,
                executionTimeMs: 0,
                httpStatus: 200,
              },
            });
          },
          { maxWait: 10_000, timeout: 20_000 }
        );

        processedCount += 1;
        totalSpansExtracted += verifiedSpans.length;
      } catch {
        failedRecordIds.push(rec.id);
      } finally {
        inFlightIds.delete(rec.id);
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, Math.max(1, candidates.length)) }, () =>
      worker()
    )
  );

  const finalClassifiedCount = await prisma.aIClassification.count({
    where: { classificationVersion: CURRENT_CLASSIFICATION_VERSION },
  });

  return {
    mode: "EXECUTED" as const,
    classifierName: OFFLINE_CLASSIFIER_NAME,
    classifierVersion: OFFLINE_CLASSIFIER_VERSION,
    classificationSource: OFFLINE_CLASSIFICATION_SOURCE,
    totalEligible,
    alreadyClassifiedCount,
    selectedCandidateCount: candidates.length,
    processedCount,
    skippedCount,
    totalSpansExtracted,
    failedCount: failedRecordIds.length,
    failedRecordIds,
    remainingUnclassified: Math.max(0, totalEligible - finalClassifiedCount),
    durationMs: Date.now() - startedAt,
  };
}

/**
 * Updates existing OFFLINE_HEURISTIC classifications in-place to the current
 * OFFLINE_CLASSIFIER_VERSION without touching AI_CANDIDATE or DETERMINISTIC_FALLBACK
 * rows and without creating duplicate AIClassification records.
 */
export async function reclassifyOfflineHeuristicBatch(options?: {
  batchSize?: number;
  concurrency?: number;
}) {
  const batchSize = Math.min(Math.max(options?.batchSize ?? 500, 1), 1000);
  const concurrency = Math.min(Math.max(options?.concurrency ?? 10, 1), 12);
  const startedAt = Date.now();

  const targets = await prisma.aIClassification.findMany({
    where: {
      classificationSource: OFFLINE_CLASSIFICATION_SOURCE,
      modelIdentifier: { not: OFFLINE_CLASSIFIER_VERSION },
    },
    orderBy: { createdAt: "desc" },
    take: batchSize,
    select: {
      id: true,
      sourceRecordId: true,
      sourceRecord: { select: { sanitizedContent: true } },
    },
  });

  let processedCount = 0;
  let totalSpansExtracted = 0;
  const failedRecordIds: string[] = [];
  let nextIdx = 0;

  const worker = async () => {
    while (true) {
      const idx = nextIdx++;
      if (idx >= targets.length) return;
      const row = targets[idx];
      try {
        const sanitizedContent = row.sourceRecord.sanitizedContent;
        const { output, metadata } = classifyOfflineHeuristic(sanitizedContent);
        const verifiedSpans = extractValidatedSpans(
          sanitizedContent,
          output.evidenceSpans
        );

        await prisma.$transaction(
          async (tx) => {
            await tx.aIClassification.update({
              where: { id: row.id },
              data: {
                modelIdentifier: OFFLINE_CLASSIFIER_VERSION,
                customerRelationshipType: output.customerRelationshipType,
                reportedRepeatBehavior: output.reportedRepeatBehavior,
                epistemicClaimBasis: output.epistemicClaimBasis,
                aspectTagsJson: output.aspectTags,
                rawOutputJson: JSON.parse(
                  JSON.stringify({ ...output, offlineMetadata: metadata })
                ),
                uncertaintyFlag: output.uncertaintyFlag,
                confidenceScore: null,
              },
            });

            await tx.evidenceSpan.deleteMany({
              where: { classificationId: row.id },
            });

            if (verifiedSpans.length > 0) {
              await tx.evidenceSpan.createMany({
                data: verifiedSpans.map((span) => ({
                  sourceRecordId: row.sourceRecordId,
                  classificationId: row.id,
                  exactText: span.exactText,
                  spanType: span.spanType,
                  startOffset: span.startOffset,
                  endOffset: span.endOffset,
                })),
              });
            }
          },
          { maxWait: 10_000, timeout: 20_000 }
        );

        processedCount += 1;
        totalSpansExtracted += verifiedSpans.length;
      } catch {
        failedRecordIds.push(row.sourceRecordId);
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, Math.max(1, targets.length)) }, () =>
      worker()
    )
  );

  const remainingOutdated = await prisma.aIClassification.count({
    where: {
      classificationSource: OFFLINE_CLASSIFICATION_SOURCE,
      modelIdentifier: { not: OFFLINE_CLASSIFIER_VERSION },
    },
  });

  return {
    mode: "RECLASSIFIED_IN_PLACE" as const,
    classifierVersion: OFFLINE_CLASSIFIER_VERSION,
    selectedCandidateCount: targets.length,
    processedCount,
    totalSpansExtracted,
    failedCount: failedRecordIds.length,
    failedRecordIds,
    remainingOutdated,
    durationMs: Date.now() - startedAt,
  };
}
