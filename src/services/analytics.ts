import { prisma } from "@/lib/db";

export async function getEvidenceFunnelAnalytics() {
  const [
    runs,
    sources,
    totalRecords,
    totalOccurrences,
    excludedRecords,
    instaHelpExcluded,
    ucSpecificCount,
    contextualCount,
    classifications,
    humanReviews,
    goldenCount,
    evalRuns,
  ] = await Promise.all([
    prisma.sourceCollectionRun.findMany({
      include: { source: true },
      orderBy: { startedAt: "desc" },
    }),
    prisma.source.findMany({
      include: { _count: { select: { occurrences: true, collectionRuns: true } } },
    }),
    prisma.sourceRecord.count({ where: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } } }),
    prisma.sourceOccurrence.count({
      where: { sourceRecord: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } } },
    }),
    prisma.sourceRecord.count({
      where: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" }, isExcludedFromAnalysis: true },
    }),
    prisma.sourceRecord.count({
      where: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isExcludedFromAnalysis: true,
        exclusionReason: { contains: "InstaHelp" },
      },
    }),
    prisma.sourceRecord.count({
      where: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        domainScope: "URBAN_COMPANY_SPECIFIC",
      },
    }),
    prisma.sourceRecord.count({
      where: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        domainScope: "BROADER_HOME_SERVICES_CONTEXT",
      },
    }),
    prisma.aIClassification.findMany({
      where: { sourceRecord: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } } },
      select: {
        classificationSource: true,
        customerRelationshipType: true,
        reportedRepeatBehavior: true,
        reviewStatus: true,
        aspectTagsJson: true,
      },
    }),
    prisma.humanReview.count(),
    prisma.goldenSetRecord.count(),
    prisma.evaluationRun.count(),
  ]);

  const empiricalRuns = runs.filter((r) => r.source.sourceKey !== "SYNTHETIC_HARNESS");
  const rawAttempted = empiricalRuns.reduce((acc, r) => acc + r.recordsAttempted, 0);
  const rawRejected = empiricalRuns.reduce((acc, r) => acc + r.recordsRejected, 0);
  const duplicatesRemoved = empiricalRuns.reduce((acc, r) => acc + r.analyticalDuplicateCount, 0);

  const repeatCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  const frictionCounts: Record<string, number> = {};
  const reviewStatusCounts: Record<string, number> = {};

  for (const c of classifications) {
    repeatCounts[c.reportedRepeatBehavior] = (repeatCounts[c.reportedRepeatBehavior] ?? 0) + 1;
    reviewStatusCounts[c.reviewStatus] = (reviewStatusCounts[c.reviewStatus] ?? 0) + 1;
    const tags = Array.isArray(c.aspectTagsJson) ? (c.aspectTagsJson as any[]) : [];
    for (const t of tags) {
      if (t.serviceCategory) {
        categoryCounts[t.serviceCategory] = (categoryCounts[t.serviceCategory] ?? 0) + 1;
      }
      if (t.frictionCategory) {
        frictionCounts[t.frictionCategory] = (frictionCounts[t.frictionCategory] ?? 0) + 1;
      }
    }
  }

  return {
    funnel: {
      rawAttempted,
      retrievalFailures: runs.filter((r) => r.runStatus.startsWith("FAILED")).length,
      recordsParsed: rawAttempted - rawRejected,
      uniqueSourceRecords: totalRecords,
      totalOccurrences,
      duplicatesRemoved,
      shortOrExcludedTotal: excludedRecords,
      instaHelpExcluded,
      eligibleActiveRecords: totalRecords - excludedRecords,
      ucSpecificCount,
      contextualCount,
      classifiedCount: classifications.length,
      explicitRepeatAccounts: repeatCounts["REPEAT_BOOKING_EXPLICITLY_REPORTED"] ?? 0,
      explicitNonReturnAccounts: repeatCounts["EXPLICIT_NON_RETURN_REPORTED"] ?? 0,
      explicitSwitchingAccounts: repeatCounts["ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED"] ?? 0,
      unknownSubsequentBehavior:
        (repeatCounts["NO_REPEAT_INFORMATION"] ?? 0) + (repeatCounts["AMBIGUOUS_BEHAVIOR"] ?? 0),
      humanReviewedCount: humanReviews,
      goldenSetCount: goldenCount,
      evaluationRunsCount: evalRuns,
    },
    distributions: {
      sources: sources.map((s) => ({
        sourceKey: s.sourceKey,
        name: s.name,
        occurrences: s._count.occurrences,
        runs: s._count.collectionRuns,
      })),
      repeatBehavior: repeatCounts,
      serviceCategory: categoryCounts,
      frictionCategory: frictionCounts,
      reviewStatus: reviewStatusCounts,
    },
    recentRuns: runs.slice(0, 15).map((r) => ({
      id: r.id,
      sourceKey: r.source.sourceKey,
      startedAt: r.startedAt,
      runStatus: r.runStatus,
      recordsAttempted: r.recordsAttempted,
      recordsAccepted: r.recordsAccepted,
      duplicatesLinked: r.analyticalDuplicateCount,
    })),
  };
}
