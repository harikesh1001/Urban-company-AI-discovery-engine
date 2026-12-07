import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrComputeCached } from "@/lib/ttlCache";

export async function GET() {
  try {
    const summary = await getOrComputeCached("audit:qc:v1", 300_000, async () => {
      // Run in two small batches with graceful fallback to avoid pooler saturation
      const [
        totalRecords,
        verifiedPublicCount,
        unverifiedCandidateCount,
        syntheticFixtureCount,
      ] = await Promise.all([
        prisma.sourceRecord.count(),
        prisma.sourceRecord.count({ where: { provenanceTier: "VERIFIED_PUBLIC" } }),
        prisma.sourceRecord.count({
          where: { provenanceTier: "UNVERIFIED_PUBLIC_CANDIDATE" },
        }),
        prisma.sourceRecord.count({
          where: { provenanceTier: "SYNTHETIC_TEST_FIXTURE" },
        }),
      ]);

      const [
        flaggedIncompleteCount,
        totalOccurrences,
        totalClassifications,
        fallbackCount,
      ] = await Promise.all([
        prisma.sourceRecord.count({ where: { isExcludedFromAnalysis: true } }),
        prisma.sourceOccurrence.count(),
        prisma.aIClassification.count(),
        prisma.aIClassification.count({
          where: { classificationSource: "DETERMINISTIC_FALLBACK" },
        }),
      ]);

      return {
        totalRecords,
        verifiedPublicCount,
        unverifiedCandidateCount,
        syntheticFixtureCount,
        flaggedIncompleteCount,
        totalOccurrences,
        totalClassifications,
        fallbackCount,
      };
    });

    return NextResponse.json(
      { summary },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to compute QC summary" },
      { status: 500 }
    );
  }
}
