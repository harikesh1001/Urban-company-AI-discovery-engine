import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const classifications = await prisma.aIClassification.findMany({
      where: {
        sourceRecord: {
          provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
          isExcludedFromAnalysis: false,
        },
      },
      include: {
        sourceRecord: {
          include: {
            occurrences: {
              include: { source: true },
              take: 1,
            },
            evidenceSpans: {
              take: 2,
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 160,
    });

    const buckets = new Map<
      string,
      {
        frictionCategory: string;
        recordIds: Set<string>;
        services: Record<string, number>;
        sources: Record<string, number>;
        positiveCount: number;
        negativeCount: number;
        evidenceLinks: Array<{
          evidenceSpanId: string;
          sourceOccurrenceId: string;
          exactText: string;
        }>;
      }
    >();

    for (const c of classifications) {
      const tags = Array.isArray(c.aspectTagsJson)
        ? (c.aspectTagsJson as any[])
        : [];
      const occ = c.sourceRecord.occurrences[0];
      const span = c.sourceRecord.evidenceSpans[0];
      const srcKey = occ?.source?.sourceKey ?? "UNKNOWN";

      for (const t of tags) {
        const friction = t.frictionCategory || "OTHER_OR_UNSPECIFIED";
        if (!buckets.has(friction)) {
          buckets.set(friction, {
            frictionCategory: friction,
            recordIds: new Set(),
            services: {},
            sources: {},
            positiveCount: 0,
            negativeCount: 0,
            evidenceLinks: [],
          });
        }
        const b = buckets.get(friction)!;
        b.recordIds.add(c.sourceRecordId);
        if (t.serviceCategory) {
          b.services[t.serviceCategory] = (b.services[t.serviceCategory] ?? 0) + 1;
        }
        b.sources[srcKey] = (b.sources[srcKey] ?? 0) + 1;
        if (t.aspectSentiment === "POSITIVE") b.positiveCount += 1;
        if (t.aspectSentiment === "NEGATIVE") b.negativeCount += 1;

        if (
          occ &&
          span &&
          b.evidenceLinks.length < 5 &&
          !b.evidenceLinks.some((l) => l.evidenceSpanId === span.id)
        ) {
          b.evidenceLinks.push({
            evidenceSpanId: span.id,
            sourceOccurrenceId: occ.id,
            exactText: span.exactText,
          });
        }
      }
    }

    const candidates = Array.from(buckets.values())
      .filter((b) => b.recordIds.size >= 2)
      .sort((a, b) => b.recordIds.size - a.recordIds.size)
      .map((b) => ({
        suggestedTitle: `${b.frictionCategory.replace(/_/g, " ")} — Customer Friction Pattern`,
        frictionCategory: b.frictionCategory,
        uniqueRecordCount: b.recordIds.size,
        positiveCount: b.positiveCount,
        negativeCount: b.negativeCount,
        serviceDistribution: b.services,
        sourceDistribution: b.sources,
        epistemicStatus: "EXPLORATORY_DISCOVERY" as const,
        sampleEvidenceLinks: b.evidenceLinks,
      }));

    return NextResponse.json({ candidates });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to compute candidate themes",
      },
      { status: 500 }
    );
  }
}
