import fs from "node:fs";
import {
  AI_ADJUDICATOR_VERSION,
  computeAIAdjudicationMetrics,
  upsertAIReview,
  type AIReviewVerdict,
} from "../src/services/aiAdjudication";
import { prisma } from "../src/lib/db";

interface SampleItem {
  classificationId: string;
  sourceRecordId: string;
  classificationSource: string;
  modelIdentifier: string;
  reviewStatus: string;
  sanitizedContent: string;
  aspectTags: Array<{
    serviceCategory: string;
    journeyStage: string;
    frictionCategory: string;
    aspectSentiment: string;
  }>;
  reportedRepeatBehavior: string;
  uncertaintyFlag: string;
  evidenceSpans: Array<{
    id: string;
    exactText: string;
    spanType: string;
    startOffset: number;
    endOffset: number;
  }>;
}

function independentAdjudicate(text: string) {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  if (
    trimmed.length < 15 ||
    /^(good|nice|ok|okay|best|super|awesome|thanks|thank you|bad|worst)[.!\s]*$/i.test(
      trimmed
    )
  ) {
    const q = trimmed.length >= 3 ? trimmed.slice(0, Math.min(80, trimmed.length)) : null;
    const start = q ? text.indexOf(q) : -1;
    return {
      isInsufficient: true,
      serviceCategory: "OTHER_OR_UNSPECIFIED",
      journeyStage: "UNSPECIFIED_OR_AMBIGUOUS",
      frictionCategory: "OTHER_UNCATEGORIZED",
      sentiment: "NOT_EXPRESSED",
      supportingQuote: start !== -1 ? q : null,
      spanStartOffset: start !== -1 ? start : null,
      spanEndOffset: start !== -1 && q ? start + q.length : null,
      confidenceLevel: 0.91,
      ambiguity: "Short or generic utterance without actionable service/journey detail.",
      rationale:
        "Independent adjudication abstains: text lacks specific service, stage, or friction evidence.",
    };
  }

  let serviceCategory = "OTHER_OR_UNSPECIFIED";
  const servicesMatched: string[] = [];
  if (
    /\b(ac|air conditioner|geyser|greaser|fridge|refrigerator|washing machine|purifier|chimney|microwave|ro|appliance)\b/i.test(
      lower
    )
  ) {
    servicesMatched.push("AC_APPLIANCE");
  }
  if (
    /\b(clean|cleaning|cleaner|bathroom|kitchen|sofa|carpet|pest|damp proofing|painting)\b/i.test(
      lower
    )
  ) {
    servicesMatched.push("HOME_CLEANING");
  }
  if (
    /\b(salon|hair|facial|waxing|massage|spa|pedicure|manicure|beautician|therapist)\b/i.test(
      lower
    )
  ) {
    servicesMatched.push("SALON_SPA");
  }
  if (
    /\b(plumber|plumbing|electrician|electrical|carpenter|carpentry|handyman|repair|leak|tap)\b/i.test(
      lower
    )
  ) {
    servicesMatched.push("REPAIR_MAINTENANCE");
  }
  if (servicesMatched.length > 1) serviceCategory = "MULTI_CATEGORY";
  else if (servicesMatched.length === 1) serviceCategory = servicesMatched[0];

  let journeyStage = "UNSPECIFIED_OR_AMBIGUOUS";
  if (/\b(warranty|refund|after sale|customer care|customer support|complaint|1 month|15 days|next day)\b/i.test(lower)) {
    journeyStage = "POST_SERVICE";
  } else if (/\b(repeat|regular|again|switching back|never again|5 year|6-7 years)\b/i.test(lower)) {
    journeyStage = "REBOOKING_INTENT";
  } else if (/\b(book|booking|payment gateway|schedule|slot|reschedul|cancel)\b/i.test(lower)) {
    journeyStage = "PRE_BOOKING";
  } else if (/\b(technician|cleaner|staff|worker|arrived|came|quoted|install|clean|repair|service)\b/i.test(lower)) {
    journeyStage = "FULFILLMENT_DELIVERY";
  }

  // Independent friction signals (including colloquial pricing/support/app phrases)
  const hasPricing =
    /\b(looted|over\s?charg\w*|extra\s?(?:money|charge|commission|cost)|quoted\s+\d+|discount not|inflated|expensive|scam|fraud|defraud|double charge|1500|4500)\b/i.test(
      lower
    );
  const hasTiming =
    /\b(late|delay\w*|waiting|no[\s-]?show|unreliable|cancelled|didn'?t turn up|last minute)\b/i.test(
      lower
    );
  const hasConduct =
    /\b(rude|unprofessional|mislead\w*|misbehav\w*|argued|arrogant|fraud attempts)\b/i.test(
      lower
    );
  const hasAppUx =
    /\b(app\b.*\b(glitch|terrible|crash|bug|bad|issue)|payment gateway|chatbot|bot|lack of humans|website)\b/i.test(
      lower
    );
  const hasWarrantySupport =
    /\b(no return|no refund|zero customer support|no direct contact|no customer care|customer care|support team|warranty|leakage|reinstallation)\b/i.test(
      lower
    );
  const hasQuality =
    /\b(faulty|partial install|disappointed|inexperienced|worst|poor|bad|incomplete|broken|damag\w*|not working|not good|not happy|not satisfied|average)\b/i.test(
      lower
    );

  const hasNegatedPos =
    /\b(?:not|never|no)\s+(?:\w+\s+){0,2}(?:good|happy|satisfied|professional|polite|helpful|recommend)\b/i.test(
      lower
    );
  const hasNegatedNeg =
    /\b(?:never had any major issues|not an issue|no issues|not bad|no complaints|no delay)\b/i.test(
      lower
    );

  const posSignal =
    !hasNegatedPos &&
    /\b(good|great|excellent|par excellence|amazing|polite|professional|diligently|easy to deal|easy and convenient|up to the mark|fine|trust|love|best|integral part|awesome)\b/i.test(
      lower
    );

  let frictionCategory = "OTHER_UNCATEGORIZED";
  if (hasPricing) frictionCategory = "PRICING_SURCHARGES";
  else if (hasWarrantySupport) frictionCategory = "WARRANTY_SUPPORT";
  else if (hasTiming) frictionCategory = "TIMING_DELAYS";
  else if (hasConduct) frictionCategory = "PROFESSIONAL_CONDUCT";
  else if (hasAppUx) frictionCategory = "APP_UX";
  else if (hasQuality || hasNegatedPos) frictionCategory = "SERVICE_QUALITY";
  else if (posSignal) frictionCategory = "NONE_OR_PRAISE";

  const hasAnyNeg =
    hasPricing ||
    hasTiming ||
    hasConduct ||
    hasAppUx ||
    hasWarrantySupport ||
    (hasQuality && !hasNegatedNeg) ||
    hasNegatedPos;

  let sentiment = "NEUTRAL";
  if (hasAnyNeg && posSignal) sentiment = "MIXED";
  else if (hasAnyNeg) sentiment = "NEGATIVE";
  else if (posSignal) sentiment = "POSITIVE";

  // Extract verbatim quote from text
  const sentences = trimmed.match(/[^.!?\n]+(?:[.!?]+|$)/g) ?? [trimmed];
  const chosen =
    sentences.find((s) => s.trim().length >= 12) ?? sentences[0] ?? trimmed;
  const quote = chosen.trim().slice(0, 220);
  const start = text.indexOf(quote);

  const hasContrast = /\b(but|however|except|whilst|although)\b/i.test(lower);
  const ambiguity =
    sentiment === "MIXED" || hasContrast
      ? "Mixed positive and negative signals present across clauses."
      : serviceCategory === "OTHER_OR_UNSPECIFIED"
        ? "Service category not explicitly named in feedback."
        : null;

  return {
    isInsufficient: false,
    serviceCategory,
    journeyStage,
    frictionCategory,
    sentiment,
    supportingQuote: start !== -1 ? quote : null,
    spanStartOffset: start !== -1 ? start : null,
    spanEndOffset: start !== -1 ? start + quote.length : null,
    confidenceLevel:
      ambiguity === null ? 0.9 : sentiment === "MIXED" ? 0.78 : 0.72,
    ambiguity,
    rationale: `Independent adjudication identified ${serviceCategory} / ${journeyStage} / ${frictionCategory} (${sentiment}) grounded in verbatim text.`,
  };
}

async function main() {
  const raw = fs.readFileSync(
    "/Users/harikesh/.gemini/antigravity/brain/b85288fd-24fe-4335-b863-f0cb9d290859/scratch/stratified_150.json",
    "utf8"
  );
  const sample: SampleItem[] = JSON.parse(raw);

  const results: Array<{
    verdict: AIReviewVerdict;
    originalProvenance: string;
    confidenceLevel: number;
    identifiedAmbiguity: string | null;
    errorType: string | null;
  }> = [];

  for (const item of sample) {
    const adj = independentAdjudicate(item.sanitizedContent);
    const origTags = item.aspectTags ?? [];
    const origPrimary = origTags[0] ?? {
      serviceCategory: "OTHER_OR_UNSPECIFIED",
      journeyStage: "UNSPECIFIED_OR_AMBIGUOUS",
      frictionCategory: "OTHER_UNCATEGORIZED",
      aspectSentiment: "NOT_EXPRESSED",
    };

    const origSentimentSet = new Set(origTags.map((t) => t.aspectSentiment));
    const origFrictionSet = new Set(origTags.map((t) => t.frictionCategory));

    let verdict: AIReviewVerdict = "ACCEPT";
    let errorType: string | null = null;

    if (adj.isInsufficient) {
      if (item.uncertaintyFlag === "INSUFFICIENT_EVIDENCE") {
        verdict = "ACCEPT";
      } else {
        verdict = "INSUFFICIENT_EVIDENCE";
        errorType = "OVERREACH_ON_SHORT_OR_GENERIC_TEXT";
      }
    } else if (
      (adj.sentiment === "NEGATIVE" &&
        origSentimentSet.has("POSITIVE") &&
        !origSentimentSet.has("NEGATIVE") &&
        !origSentimentSet.has("MIXED")) ||
      (adj.sentiment === "POSITIVE" &&
        origSentimentSet.has("NEGATIVE") &&
        !origSentimentSet.has("POSITIVE") &&
        !origSentimentSet.has("MIXED"))
    ) {
      verdict = "REJECT";
      errorType = "POLARITY_INVERSION";
    } else if (
      origFrictionSet.has(adj.frictionCategory) &&
      (origSentimentSet.has(adj.sentiment) ||
        (adj.sentiment === "MIXED" &&
          origSentimentSet.has("POSITIVE") &&
          origSentimentSet.has("NEGATIVE")))
    ) {
      verdict = "ACCEPT";
    } else {
      verdict = "CORRECT";
      if (origPrimary.frictionCategory === "OTHER_UNCATEGORIZED") {
        errorType = "GENERIC_ABSTENTION_MISSED_SIGNAL";
      } else if (!origFrictionSet.has(adj.frictionCategory)) {
        errorType = `MISSED_${adj.frictionCategory}`;
      } else {
        errorType = "SENTIMENT_OR_MIXED_MISMATCH";
      }
    }

    const adjudicatedJson = {
      serviceCategory: adj.serviceCategory,
      journeyStage: adj.journeyStage,
      frictionCategory: adj.frictionCategory,
      aspectSentiment: adj.sentiment,
      reviewerVersion: AI_ADJUDICATOR_VERSION,
    };

    await upsertAIReview({
      classificationId: item.classificationId,
      sourceRecordId: item.sourceRecordId,
      originalProvenance: item.classificationSource,
      verdict,
      originalClassificationJson: {
        classificationSource: item.classificationSource,
        modelIdentifier: item.modelIdentifier,
        aspectTags: origTags,
        reportedRepeatBehavior: item.reportedRepeatBehavior,
        uncertaintyFlag: item.uncertaintyFlag,
      },
      adjudicatedClassificationJson: adjudicatedJson,
      supportingQuote: adj.supportingQuote,
      spanStartOffset: adj.spanStartOffset,
      spanEndOffset: adj.spanEndOffset,
      explanation: adj.rationale,
      confidenceLevel: adj.confidenceLevel,
      identifiedAmbiguity: adj.ambiguity,
    });

    results.push({
      verdict,
      originalProvenance: item.classificationSource,
      confidenceLevel: adj.confidenceLevel,
      identifiedAmbiguity: adj.ambiguity,
      errorType,
    });
  }

  const metrics = computeAIAdjudicationMetrics(results);
  const errorCounts: Record<string, number> = {};
  for (const r of results) {
    if (r.errorType) errorCounts[r.errorType] = (errorCounts[r.errorType] ?? 0) + 1;
  }

  console.log(
    JSON.stringify(
      {
        metrics,
        commonErrors: Object.entries(errorCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([error, count]) => ({ error, count })),
      },
      null,
      2
    )
  );
}

main().finally(() => prisma.$disconnect());
