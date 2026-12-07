import { prisma } from "@/lib/db";
import { getOrComputeCached } from "@/lib/ttlCache";

export interface JourneyStageSummary {
  stage: string;
  uniqueRecordCount: number;
  positiveCount: number;
  negativeCount: number;
  mixedOrNeutralCount: number;
  topFrictions: Array<{ friction: string; count: number }>;
  topServices: Array<{ service: string; count: number }>;
  repeatSignals: {
    repeatReported: number;
    nonReturnReported: number;
    alternativeProviderReported: number;
    unknownOrNone: number;
  };
  sampleSpans: Array<{
    recordId: string;
    exactText: string;
    spanType: string;
  }>;
}

export async function getCustomerJourneyIntelligence() {
  return getOrComputeCached("journey:intelligence:v1", 300_000, async () => {
  const classifications = await prisma.aIClassification.findMany({
    where: {
      sourceRecord: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isExcludedFromAnalysis: false,
      },
    },
    include: {
      sourceRecord: {
        select: {
          id: true,
          evidenceSpans: {
            select: { exactText: true, spanType: true },
            take: 2,
          },
        },
      },
    },
  });

  const stageMap = new Map<
    string,
    {
      recordIds: Set<string>;
      positiveRecordIds: Set<string>;
      negativeRecordIds: Set<string>;
      mixedRecordIds: Set<string>;
      frictions: Record<string, number>;
      services: Record<string, number>;
      repeatRecordIds: Set<string>;
      nonReturnRecordIds: Set<string>;
      altRecordIds: Set<string>;
      unknownRepeatRecordIds: Set<string>;
      sampleSpans: Array<{
        recordId: string;
        exactText: string;
        spanType: string;
      }>;
    }
  >();

  for (const c of classifications) {
    const tags = Array.isArray(c.aspectTagsJson)
      ? (c.aspectTagsJson as any[])
      : [];
    const seenStagesForRecord = new Set<string>();

    for (const t of tags) {
      const stage = t.journeyStage || "UNSPECIFIED_OR_AMBIGUOUS";
      if (!stageMap.has(stage)) {
        stageMap.set(stage, {
          recordIds: new Set(),
          positiveRecordIds: new Set(),
          negativeRecordIds: new Set(),
          mixedRecordIds: new Set(),
          frictions: {},
          services: {},
          repeatRecordIds: new Set(),
          nonReturnRecordIds: new Set(),
          altRecordIds: new Set(),
          unknownRepeatRecordIds: new Set(),
          sampleSpans: [],
        });
      }
      const bucket = stageMap.get(stage)!;
      bucket.recordIds.add(c.sourceRecordId);

      if (t.aspectSentiment === "POSITIVE") {
        bucket.positiveRecordIds.add(c.sourceRecordId);
      } else if (t.aspectSentiment === "NEGATIVE") {
        bucket.negativeRecordIds.add(c.sourceRecordId);
      } else {
        bucket.mixedRecordIds.add(c.sourceRecordId);
      }

      if (t.frictionCategory) {
        bucket.frictions[t.frictionCategory] =
          (bucket.frictions[t.frictionCategory] ?? 0) + 1;
      }
      if (t.serviceCategory) {
        bucket.services[t.serviceCategory] =
          (bucket.services[t.serviceCategory] ?? 0) + 1;
      }

      if (!seenStagesForRecord.has(stage)) {
        seenStagesForRecord.add(stage);
        if (c.reportedRepeatBehavior === "REPEAT_BOOKING_EXPLICITLY_REPORTED") {
          bucket.repeatRecordIds.add(c.sourceRecordId);
        } else if (
          c.reportedRepeatBehavior === "EXPLICIT_NON_RETURN_REPORTED"
        ) {
          bucket.nonReturnRecordIds.add(c.sourceRecordId);
        } else if (
          c.reportedRepeatBehavior === "ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED"
        ) {
          bucket.altRecordIds.add(c.sourceRecordId);
        } else {
          bucket.unknownRepeatRecordIds.add(c.sourceRecordId);
        }

        const span = c.sourceRecord.evidenceSpans[0];
        if (span && bucket.sampleSpans.length < 3) {
          bucket.sampleSpans.push({
            recordId: c.sourceRecordId,
            exactText: span.exactText,
            spanType: span.spanType,
          });
        }
      }
    }
  }

  const stageOrder = [
    "DISCOVERY",
    "PRE_BOOKING",
    "FULFILLMENT_DELIVERY",
    "POST_SERVICE",
    "REBOOKING_INTENT",
    "UNSPECIFIED_OR_AMBIGUOUS",
  ];

  const stages: JourneyStageSummary[] = Array.from(stageMap.entries())
    .sort(([a], [b]) => {
      const ia = stageOrder.indexOf(a);
      const ib = stageOrder.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })
    .map(([stage, b]) => ({
      stage,
      uniqueRecordCount: b.recordIds.size,
      positiveCount: b.positiveRecordIds.size,
      negativeCount: b.negativeRecordIds.size,
      mixedOrNeutralCount: b.mixedRecordIds.size,
      topFrictions: Object.entries(b.frictions)
        .sort(([, x], [, y]) => y - x)
        .slice(0, 4)
        .map(([friction, count]) => ({ friction, count })),
      topServices: Object.entries(b.services)
        .sort(([, x], [, y]) => y - x)
        .slice(0, 4)
        .map(([service, count]) => ({ service, count })),
      repeatSignals: {
        repeatReported: b.repeatRecordIds.size,
        nonReturnReported: b.nonReturnRecordIds.size,
        alternativeProviderReported: b.altRecordIds.size,
        unknownOrNone: b.unknownRepeatRecordIds.size,
      },
      sampleSpans: b.sampleSpans,
    }));

  return {
    totalClassifiedUniqueRecords: new Set(
      classifications.map((c) => c.sourceRecordId)
    ).size,
    stages,
    note: "Counts reflect unique classified SourceRecords mentioning each stage (a single record can span multiple stages; occurrences are deduplicated).",
  };
  });
}
