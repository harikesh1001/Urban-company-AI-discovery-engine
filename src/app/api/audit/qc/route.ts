import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const [
    totalRecords,
    verifiedPublicCount,
    unverifiedCandidateCount,
    syntheticFixtureCount,
    flaggedIncompleteCount,
    totalOccurrences,
    totalClassifications,
    fallbackCount,
  ] = await Promise.all([
    prisma.sourceRecord.count(),
    prisma.sourceRecord.count({ where: { provenanceTier: "VERIFIED_PUBLIC" } }),
    prisma.sourceRecord.count({ where: { provenanceTier: "UNVERIFIED_PUBLIC_CANDIDATE" } }),
    prisma.sourceRecord.count({ where: { provenanceTier: "SYNTHETIC_TEST_FIXTURE" } }),
    prisma.sourceRecord.count({ where: { isExcludedFromAnalysis: true } }),
    prisma.sourceOccurrence.count(),
    prisma.aIClassification.count(),
    prisma.aIClassification.count({ where: { classificationSource: "DETERMINISTIC_FALLBACK" } }),
  ]);

  return NextResponse.json({
    summary: {
      totalRecords,
      verifiedPublicCount,
      unverifiedCandidateCount,
      syntheticFixtureCount,
      flaggedIncompleteCount,
      totalOccurrences,
      totalClassifications,
      fallbackCount,
    },
  });
}
