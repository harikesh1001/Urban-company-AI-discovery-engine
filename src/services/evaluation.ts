import { prisma } from "@/lib/db";

export interface GoldenAnnotationInput {
  sourceRecordId: string;
  annotatorName: string;
  expectedRelationshipType: string;
  expectedRepeatBehavior: string;
  expectedFrictionCategory: string;
  expectedSpans: Array<{ exactText: string; spanType: string }>;
  difficultyTier: "STRAIGHTFORWARD" | "AMBIGUOUS" | "HARD_COUNTER_EXAMPLE";
  secondAnnotatorName?: string;
  adjudicationNotes?: string;
}

export interface EvaluationComparisonInput {
  goldenRecordId: string;
  expectedRelationshipType: string;
  predictedRelationshipType: string;
  expectedRepeatBehavior: string;
  predictedRepeatBehavior: string;
  expectedFrictionCategory: string;
  predictedFrictionCategory: string;
  spanIntegrityPassed: boolean;
}

export function computeEvaluationMetrics(items: EvaluationComparisonInput[]) {
  const total = items.length;
  const perClassCounts: Record<string, { expected: number; predicted: number; matched: number }> = {};
  const confusionMatrix: Record<string, Record<string, number>> = {};
  const results: Array<{
    goldenRecordId: string;
    dimensionKey: string;
    expectedLabel: string;
    predictedLabel: string;
    classificationAgreementPassed: boolean;
    spanIntegrityPassed: boolean;
    isMeaningfulError: boolean;
  }> = [];

  let spanPassedCount = 0;

  for (const item of items) {
    if (item.spanIntegrityPassed) spanPassedCount += 1;

    const exp = item.expectedFrictionCategory || "OTHER_UNCATEGORIZED";
    const pred = item.predictedFrictionCategory || "OTHER_UNCATEGORIZED";

    if (!perClassCounts[exp]) perClassCounts[exp] = { expected: 0, predicted: 0, matched: 0 };
    if (!perClassCounts[pred]) perClassCounts[pred] = { expected: 0, predicted: 0, matched: 0 };
    perClassCounts[exp].expected += 1;
    perClassCounts[pred].predicted += 1;
    if (exp === pred) perClassCounts[exp].matched += 1;

    if (!confusionMatrix[exp]) confusionMatrix[exp] = {};
    confusionMatrix[exp][pred] = (confusionMatrix[exp][pred] ?? 0) + 1;

    const frictionMatch = exp === pred;
    const relMatch = item.expectedRelationshipType === item.predictedRelationshipType;
    const repMatch = item.expectedRepeatBehavior === item.predictedRepeatBehavior;

    results.push(
      {
        goldenRecordId: item.goldenRecordId,
        dimensionKey: "frictionCategory",
        expectedLabel: exp,
        predictedLabel: pred,
        classificationAgreementPassed: frictionMatch,
        spanIntegrityPassed: item.spanIntegrityPassed,
        isMeaningfulError: !frictionMatch || !item.spanIntegrityPassed,
      },
      {
        goldenRecordId: item.goldenRecordId,
        dimensionKey: "customerRelationshipType",
        expectedLabel: item.expectedRelationshipType,
        predictedLabel: item.predictedRelationshipType,
        classificationAgreementPassed: relMatch,
        spanIntegrityPassed: item.spanIntegrityPassed,
        isMeaningfulError: !relMatch,
      },
      {
        goldenRecordId: item.goldenRecordId,
        dimensionKey: "reportedRepeatBehavior",
        expectedLabel: item.expectedRepeatBehavior,
        predictedLabel: item.predictedRepeatBehavior,
        classificationAgreementPassed: repMatch,
        spanIntegrityPassed: item.spanIntegrityPassed,
        isMeaningfulError: !repMatch,
      }
    );
  }

  const spanIntegrityRate = total > 0 ? spanPassedCount / total : 0;

  // Report macroF1, overallAccuracy & perClassMetrics ONLY when sample size >= 5
  let macroF1: number | null = null;
  let overallAccuracy: number | null = null;
  const perClassMetrics: Record<
    string,
    { precision: number; recall: number; f1: number; support: number }
  > = {};

  if (total >= 5) {
    const classes = Object.keys(perClassCounts);
    let sumF1 = 0;
    let totalMatched = 0;
    for (const cls of classes) {
      const { expected, predicted, matched } = perClassCounts[cls];
      totalMatched += matched;
      const precision = predicted > 0 ? matched / predicted : 0;
      const recall = expected > 0 ? matched / expected : 0;
      const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
      perClassMetrics[cls] = {
        precision: Number(precision.toFixed(4)),
        recall: Number(recall.toFixed(4)),
        f1: Number(f1.toFixed(4)),
        support: expected,
      };
      sumF1 += f1;
    }
    macroF1 = classes.length > 0 ? Number((sumF1 / classes.length).toFixed(4)) : null;
    overallAccuracy = Number((totalMatched / total).toFixed(4));
  }

  const sampleLimitationNotes =
    total < 5
      ? `Insufficient sample size (n=${total} < 5): macroF1 suppressed. Single-annotator convenience sample; not population-level accuracy.`
      : total < 20
        ? `Small convenience sample (n=${total}; target ~20). Single-annotator baseline unless second reviewer adjudicated.`
        : `Evaluated on n=${total} annotated records. Treat as discovery benchmark, not population-wide accuracy.`;

  return {
    totalEvaluatedRecords: total,
    perClassCounts,
    perClassMetrics,
    confusionMatrix,
    spanIntegrityRate: Number(spanIntegrityRate.toFixed(4)),
    overallAccuracy,
    macroF1,
    sampleLimitationNotes,
    results,
  };
}

export async function annotateGoldenSetRecord(input: GoldenAnnotationInput) {
  const record = await prisma.sourceRecord.findUnique({
    where: { id: input.sourceRecordId },
  });
  if (!record) {
    throw new Error(`SourceRecord not found: ${input.sourceRecordId}`);
  }

  const hasSecondAnnotator = Boolean(input.secondAnnotatorName?.trim());
  const annotationEntry = {
    annotatorName: input.annotatorName,
    annotatedAt: new Date().toISOString(),
    expectedRelationshipType: input.expectedRelationshipType,
    expectedRepeatBehavior: input.expectedRepeatBehavior,
    expectedFrictionCategory: input.expectedFrictionCategory,
    ...(hasSecondAnnotator ? { secondAnnotatorName: input.secondAnnotatorName } : {}),
  };

  return prisma.goldenSetRecord.upsert({
    where: { sourceRecordId: input.sourceRecordId },
    update: {
      expectedRelationshipType: input.expectedRelationshipType,
      expectedRepeatBehavior: input.expectedRepeatBehavior,
      consensusLabelsJson: { frictionCategory: input.expectedFrictionCategory },
      consensusSpansJson: input.expectedSpans,
      difficultyTier: input.difficultyTier,
      singleAnnotatorFlag: !hasSecondAnnotator,
      annotationsJson: [annotationEntry],
      adjudicationNotes: input.adjudicationNotes ?? null,
    },
    create: {
      sourceRecordId: input.sourceRecordId,
      expectedRelationshipType: input.expectedRelationshipType,
      expectedRepeatBehavior: input.expectedRepeatBehavior,
      consensusLabelsJson: { frictionCategory: input.expectedFrictionCategory },
      consensusSpansJson: input.expectedSpans,
      difficultyTier: input.difficultyTier,
      singleAnnotatorFlag: !hasSecondAnnotator,
      annotationsJson: [annotationEntry],
      adjudicationNotes: input.adjudicationNotes ?? null,
    },
  });
}

export async function runGoldenSetEvaluation(
  datasetScope: "GENUINE_PUBLIC_GOLD_SET" | "SYNTHETIC_FIXTURE_SMOKE_TEST"
) {
  const allowedProvenance =
    datasetScope === "SYNTHETIC_FIXTURE_SMOKE_TEST"
      ? ["SYNTHETIC_TEST_FIXTURE"]
      : ["VERIFIED_PUBLIC", "GENUINE_INTERVIEW_NOTE"];

  const goldenRecords = await prisma.goldenSetRecord.findMany({
    where: {
      sourceRecord: {
        provenanceTier: { in: allowedProvenance },
        isTombstoned: false,
      },
    },
    include: {
      sourceRecord: {
        include: {
          classifications: { orderBy: { createdAt: "desc" }, take: 1 },
          evidenceSpans: true,
        },
      },
    },
  });

  if (goldenRecords.length === 0) {
    throw new Error(
      `No eligible GoldenSetRecord entries found for scope ${datasetScope}.`
    );
  }

  const comparisons: EvaluationComparisonInput[] = goldenRecords.map((g) => {
    const latestCls = g.sourceRecord.classifications[0];
    const tags = Array.isArray(latestCls?.aspectTagsJson)
      ? (latestCls.aspectTagsJson as Array<{ frictionCategory?: string }>)
      : [];
    const predictedFriction = tags[0]?.frictionCategory ?? "UNCLASSIFIED";
    const expectedFriction =
      (g.consensusLabelsJson as { frictionCategory?: string })?.frictionCategory ??
      "OTHER_UNCATEGORIZED";

    const spans = g.sourceRecord.evidenceSpans;
    const spanIntegrityPassed =
      spans.length > 0 &&
      spans.every(
        (s) =>
          g.sourceRecord.sanitizedContent.slice(s.startOffset, s.endOffset) ===
          s.exactText
      );

    return {
      goldenRecordId: g.id,
      expectedRelationshipType: g.expectedRelationshipType,
      predictedRelationshipType:
        latestCls?.customerRelationshipType ?? "UNCLASSIFIED",
      expectedRepeatBehavior: g.expectedRepeatBehavior,
      predictedRepeatBehavior:
        latestCls?.reportedRepeatBehavior ?? "UNCLASSIFIED",
      expectedFrictionCategory: expectedFriction,
      predictedFrictionCategory: predictedFriction,
      spanIntegrityPassed,
    };
  });

  const computed = computeEvaluationMetrics(comparisons);

  const run = await prisma.evaluationRun.create({
    data: {
      datasetScope,
      classificationVersionCode: "uc-taxonomy-v1.0.0",
      totalEvaluatedRecords: computed.totalEvaluatedRecords,
      perClassCountsJson: computed.perClassCounts,
      confusionMatrixJson: computed.confusionMatrix,
      spanIntegrityRate: computed.spanIntegrityRate,
      macroF1: computed.macroF1,
      interAnnotatorAgreementKappa: null, // Never fabricated without dual independent annotators
      sampleLimitationNotes: computed.sampleLimitationNotes,
    },
  });

  await prisma.evaluationResult.createMany({
    data: computed.results.map((r) => ({
      evaluationRunId: run.id,
      ...r,
    })),
  });

  return prisma.evaluationRun.findUniqueOrThrow({
    where: { id: run.id },
    include: { results: true },
  });
}

export interface ProvenanceAuditInput {
  sourceRecordId: string;
  classificationSource: string;
  abstained: boolean;
  spansTotal: number;
  spansExactMatched: number;
  humanLabel?: {
    expectedFrictionCategory: string;
    predictedFrictionCategory: string;
    expectedRelationshipType: string;
    predictedRelationshipType: string;
    expectedRepeatBehavior: string;
    predictedRepeatBehavior: string;
  };
}

export function computeProvenanceSplitEvaluation(records: ProvenanceAuditInput[]) {
  const groups = new Map<string, ProvenanceAuditInput[]>();
  for (const r of records) {
    if (!groups.has(r.classificationSource)) groups.set(r.classificationSource, []);
    groups.get(r.classificationSource)!.push(r);
  }

  const summarize = (items: ProvenanceAuditInput[]) => {
    const total = items.length;
    const abstainedCount = items.filter((i) => i.abstained).length;
    const totalSpans = items.reduce((s, i) => s + i.spansTotal, 0);
    const matchedSpans = items.reduce((s, i) => s + i.spansExactMatched, 0);
    const labeled = items.filter((i) => Boolean(i.humanLabel));

    const humanMetrics =
      labeled.length > 0
        ? computeEvaluationMetrics(
            labeled.map((l, idx) => ({
              goldenRecordId: `${l.sourceRecordId}_${idx}`,
              expectedFrictionCategory: l.humanLabel!.expectedFrictionCategory,
              predictedFrictionCategory: l.humanLabel!.predictedFrictionCategory,
              expectedRelationshipType: l.humanLabel!.expectedRelationshipType,
              predictedRelationshipType: l.humanLabel!.predictedRelationshipType,
              expectedRepeatBehavior: l.humanLabel!.expectedRepeatBehavior,
              predictedRepeatBehavior: l.humanLabel!.predictedRepeatBehavior,
              spanIntegrityPassed: l.spansTotal === 0 || l.spansExactMatched === l.spansTotal,
            }))
          )
        : null;

    return {
      automatedChecks: {
        totalRecords: total,
        abstainedCount,
        abstentionRate: total > 0 ? Number((abstainedCount / total).toFixed(4)) : 0,
        totalSpans,
        matchedSpans,
        evidenceSpanGroundingRate:
          totalSpans > 0 ? Number((matchedSpans / totalSpans).toFixed(4)) : 1,
      },
      humanVerifiedMetrics: {
        humanLabeledCount: labeled.length,
        accuracyVerified: labeled.length >= 5,
        overallAgreement: humanMetrics?.overallAccuracy ?? null,
        macroF1: humanMetrics?.macroF1 ?? null,
        perClassMetrics: humanMetrics?.perClassMetrics ?? {},
        confusionMatrix: humanMetrics?.confusionMatrix ?? {},
        statusNote:
          labeled.length === 0
            ? "UNVERIFIED: 0 human-labeled records in this split. Accuracy suppressed."
            : humanMetrics!.sampleLimitationNotes,
      },
    };
  };

  const byProvenance: Record<string, ReturnType<typeof summarize>> = {};
  for (const [prov, items] of groups.entries()) {
    byProvenance[prov] = summarize(items);
  }

  return {
    overall: summarize(records),
    byProvenance,
  };
}
