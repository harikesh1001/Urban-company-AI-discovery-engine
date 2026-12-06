import { prisma } from "@/lib/db";

export interface StratifiedSampleRecord {
  classificationId: string;
  sourceRecordId: string;
  classificationSource: "AI_CANDIDATE" | "DETERMINISTIC_FALLBACK" | "OFFLINE_HEURISTIC" | string;
  modelIdentifier: string;
  reviewStatus: string;
  sanitizedContent: string;
  aspectTags: any[];
  reportedRepeatBehavior: string;
  uncertaintyFlag: string;
  evidenceSpans: Array<{
    id: string;
    exactText: string;
    spanType: string;
    startOffset: number;
    endOffset: number;
  }>;
  stratumKey: string;
}

export const STRATIFIED_SAMPLE_QUOTAS = {
  AI_CANDIDATE: 50,
  DETERMINISTIC_FALLBACK: 25,
  OFFLINE_HEURISTIC: 75,
} as const;

function fnv1aHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function selectStratifiedValidationSample<
  T extends {
    classificationId: string;
    sourceRecordId: string;
    classificationSource: string;
    aspectTags: any[];
  },
>(records: T[], quotas = STRATIFIED_SAMPLE_QUOTAS): Array<T & { stratumKey: string }> {
  const result: Array<T & { stratumKey: string }> = [];

  for (const [sourceType, targetCount] of Object.entries(quotas)) {
    const pool = records.filter((r) => r.classificationSource === sourceType);
    const buckets = new Map<string, Array<T & { stratumKey: string }>>();

    for (const item of pool) {
      const firstTag = Array.isArray(item.aspectTags) ? item.aspectTags[0] : undefined;
      const stratumKey = [
        firstTag?.serviceCategory ?? "OTHER_OR_UNSPECIFIED",
        firstTag?.aspectSentiment ?? "NOT_EXPRESSED",
        firstTag?.journeyStage ?? "UNSPECIFIED_OR_AMBIGUOUS",
        firstTag?.frictionCategory ?? "OTHER_UNCATEGORIZED",
      ].join("|");

      if (!buckets.has(stratumKey)) buckets.set(stratumKey, []);
      buckets.get(stratumKey)!.push({ ...item, stratumKey });
    }

    // Deterministic sort within each stratum bucket
    const sortedBucketKeys = Array.from(buckets.keys()).sort();
    for (const k of sortedBucketKeys) {
      buckets.get(k)!.sort(
        (a, b) =>
          fnv1aHash(`uc-phase2b-20261206:${a.sourceRecordId}`) -
          fnv1aHash(`uc-phase2b-20261206:${b.sourceRecordId}`)
      );
    }

    // Round-robin across strata so every service/sentiment/stage/friction is represented
    const picked: Array<T & { stratumKey: string }> = [];
    let round = 0;
    while (picked.length < targetCount) {
      let addedInRound = false;
      for (const k of sortedBucketKeys) {
        if (picked.length >= targetCount) break;
        const arr = buckets.get(k)!;
        if (round < arr.length) {
          picked.push(arr[round]);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      round += 1;
    }

    result.push(...picked);
  }

  return result;
}

export async function getStratifiedValidationSample() {
  const rows = await prisma.aIClassification.findMany({
    where: {
      sourceRecord: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isExcludedFromAnalysis: false,
        isTombstoned: false,
      },
    },
    select: {
      id: true,
      sourceRecordId: true,
      classificationSource: true,
      modelIdentifier: true,
      reviewStatus: true,
      aspectTagsJson: true,
      reportedRepeatBehavior: true,
      uncertaintyFlag: true,
      sourceRecord: {
        select: {
          sanitizedContent: true,
          evidenceSpans: {
            select: {
              id: true,
              exactText: true,
              spanType: true,
              startOffset: true,
              endOffset: true,
            },
          },
        },
      },
    },
  });

  const normalized = rows.map((r) => ({
    classificationId: r.id,
    sourceRecordId: r.sourceRecordId,
    classificationSource: r.classificationSource,
    modelIdentifier: r.modelIdentifier,
    reviewStatus: r.reviewStatus,
    sanitizedContent: r.sourceRecord.sanitizedContent,
    aspectTags: Array.isArray(r.aspectTagsJson) ? (r.aspectTagsJson as any[]) : [],
    reportedRepeatBehavior: r.reportedRepeatBehavior,
    uncertaintyFlag: r.uncertaintyFlag,
    evidenceSpans: r.sourceRecord.evidenceSpans,
  }));

  const sample = selectStratifiedValidationSample(normalized);

  return {
    sampleSize: sample.length,
    quotas: STRATIFIED_SAMPLE_QUOTAS,
    countsByProvenance: {
      AI_CANDIDATE: sample.filter((s) => s.classificationSource === "AI_CANDIDATE").length,
      DETERMINISTIC_FALLBACK: sample.filter(
        (s) => s.classificationSource === "DETERMINISTIC_FALLBACK"
      ).length,
      OFFLINE_HEURISTIC: sample.filter((s) => s.classificationSource === "OFFLINE_HEURISTIC")
        .length,
    },
    distinctStrataCount: new Set(sample.map((s) => s.stratumKey)).size,
    humanLabelsFabricated: false,
    sample,
  };
}
