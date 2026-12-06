import { prisma } from "@/lib/db";

export type AIReviewVerdict =
  | "ACCEPT"
  | "CORRECT"
  | "REJECT"
  | "INSUFFICIENT_EVIDENCE";

export interface AIReviewInput {
  classificationId: string;
  sourceRecordId: string;
  originalProvenance: string;
  verdict: AIReviewVerdict;
  originalClassificationJson: Record<string, unknown>;
  adjudicatedClassificationJson: Record<string, unknown>;
  supportingQuote: string | null;
  spanStartOffset: number | null;
  spanEndOffset: number | null;
  explanation: string;
  confidenceLevel: number;
  identifiedAmbiguity: string | null;
  reviewerVersion?: string;
}

export const AI_ADJUDICATOR_VERSION = "antigravity-ai-adjudicator-v1.0.0";

export async function upsertAIReview(input: AIReviewInput) {
  return prisma.aIReview.upsert({
    where: { classificationId: input.classificationId },
    update: {
      verdict: input.verdict,
      originalProvenance: input.originalProvenance,
      originalClassificationJson: JSON.parse(
        JSON.stringify(input.originalClassificationJson)
      ),
      adjudicatedClassificationJson: JSON.parse(
        JSON.stringify(input.adjudicatedClassificationJson)
      ),
      supportingQuote: input.supportingQuote,
      spanStartOffset: input.spanStartOffset,
      spanEndOffset: input.spanEndOffset,
      explanation: input.explanation,
      confidenceLevel: input.confidenceLevel,
      identifiedAmbiguity: input.identifiedAmbiguity,
      reviewerProvenance: "AI_REVIEWED",
      reviewerVersion: input.reviewerVersion ?? AI_ADJUDICATOR_VERSION,
      reviewedAt: new Date(),
    },
    create: {
      classificationId: input.classificationId,
      sourceRecordId: input.sourceRecordId,
      verdict: input.verdict,
      originalProvenance: input.originalProvenance,
      originalClassificationJson: JSON.parse(
        JSON.stringify(input.originalClassificationJson)
      ),
      adjudicatedClassificationJson: JSON.parse(
        JSON.stringify(input.adjudicatedClassificationJson)
      ),
      supportingQuote: input.supportingQuote,
      spanStartOffset: input.spanStartOffset,
      spanEndOffset: input.spanEndOffset,
      explanation: input.explanation,
      confidenceLevel: input.confidenceLevel,
      identifiedAmbiguity: input.identifiedAmbiguity,
      reviewerProvenance: "AI_REVIEWED",
      reviewerVersion: input.reviewerVersion ?? AI_ADJUDICATOR_VERSION,
    },
  });
}

export function computeAIAdjudicationMetrics(
  reviews: Array<{
    verdict: string;
    originalProvenance: string;
    confidenceLevel: number;
    identifiedAmbiguity: string | null;
  }>
) {
  const total = reviews.length;
  const countVerdict = (arr: typeof reviews, v: string) =>
    arr.filter((r) => r.verdict === v).length;
  const pct = (n: number, d: number) =>
    d > 0 ? Number(((n / d) * 100).toFixed(2)) : 0;

  const accepted = countVerdict(reviews, "ACCEPT");
  const corrected = countVerdict(reviews, "CORRECT");
  const rejected = countVerdict(reviews, "REJECT");
  const insufficient = countVerdict(reviews, "INSUFFICIENT_EVIDENCE");

  const byProvenance: Record<
    string,
    {
      total: number;
      accept: number;
      correct: number;
      reject: number;
      insufficientEvidence: number;
      agreementRatePct: number;
    }
  > = {};

  for (const r of reviews) {
    if (!byProvenance[r.originalProvenance]) {
      byProvenance[r.originalProvenance] = {
        total: 0,
        accept: 0,
        correct: 0,
        reject: 0,
        insufficientEvidence: 0,
        agreementRatePct: 0,
      };
    }
    const b = byProvenance[r.originalProvenance];
    b.total += 1;
    if (r.verdict === "ACCEPT") b.accept += 1;
    else if (r.verdict === "CORRECT") b.correct += 1;
    else if (r.verdict === "REJECT") b.reject += 1;
    else if (r.verdict === "INSUFFICIENT_EVIDENCE") b.insufficientEvidence += 1;
  }

  for (const b of Object.values(byProvenance)) {
    b.agreementRatePct = pct(b.accept, b.total);
  }

  const highConf = reviews.filter((r) => r.confidenceLevel >= 0.85).length;
  const medConf = reviews.filter(
    (r) => r.confidenceLevel >= 0.65 && r.confidenceLevel < 0.85
  ).length;
  const lowConf = reviews.filter((r) => r.confidenceLevel < 0.65).length;

  return {
    metricType: "AI_ADJUDICATION_METRICS_NOT_HUMAN_GROUND_TRUTH" as const,
    totalAdjudicated: total,
    acceptanceRatePct: pct(accepted, total),
    correctionRatePct: pct(corrected, total),
    rejectionRatePct: pct(rejected, total),
    insufficientEvidenceRatePct: pct(insufficient, total),
    overallAgreementPct: pct(accepted, total),
    counts: { accepted, corrected, rejected, insufficient },
    byProvenance,
    confidenceDistribution: {
      highGte085: highConf,
      medium065To084: medConf,
      lowLt065: lowConf,
    },
  };
}

export async function getAIAdjudicationSummary() {
  const reviews = await prisma.aIReview.findMany({
    select: {
      verdict: true,
      originalProvenance: true,
      confidenceLevel: true,
      identifiedAmbiguity: true,
    },
  });
  return computeAIAdjudicationMetrics(reviews);
}
