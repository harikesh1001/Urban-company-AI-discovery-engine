import { prisma } from "@/lib/db";
import { getOrComputeCached } from "@/lib/ttlCache";
import { SYNTHETIC_SCENARIO_LIBRARY } from "@/services/syntheticScenarios";

export async function getEvidenceFunnelAnalytics() {
  return getOrComputeCached("analytics:funnel:v1", 300_000, async () => {
  const [
    runs,
    sources,
    totalRecords,
    totalOccurrences,
    excludedRecords,
    tombstonedRecords,
    instaHelpExcluded,
    ucSpecificCount,
    contextualCount,
    classifications,
    humanReviews,
    themesCount,
    validatedThemesCount,
    insightsCount,
    opportunitiesCount,
    experimentsCount,
    goldenCount,
    evalRuns,
    occurrenceTimestamps,
    evidenceSpanCount,
  ] = await Promise.all([
    prisma.sourceCollectionRun.findMany({
      include: { source: true },
      orderBy: { startedAt: "desc" },
    }),
    prisma.source.findMany({
      include: { _count: { select: { occurrences: true, collectionRuns: true } } },
    }),
    prisma.sourceRecord.count({
      where: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } },
    }),
    prisma.sourceOccurrence.count({
      where: {
        sourceRecord: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } },
      },
    }),
    prisma.sourceRecord.count({
      where: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isExcludedFromAnalysis: true,
      },
    }),
    prisma.sourceRecord.count({
      where: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isTombstoned: true,
      },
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
      where: {
        sourceRecord: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } },
      },
      select: {
        classificationSource: true,
        customerRelationshipType: true,
        reportedRepeatBehavior: true,
        reviewStatus: true,
        aspectTagsJson: true,
      },
    }),
    prisma.humanReview.count(),
    prisma.researchTheme.count(),
    prisma.researchTheme.count({
      where: { researchLane: "VALIDATED_RESEARCH" },
    }),
    prisma.researchInsight.count(),
    prisma.productOpportunity.count(),
    prisma.researchExperiment.count(),
    prisma.goldenSetRecord.count(),
    prisma.evaluationRun.count(),
    prisma.sourceOccurrence.findMany({
      where: {
        sourceRecord: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } },
      },
      select: {
        publishedAt: true,
        collectedAt: true,
        platformMetadataJson: true,
      },
    }),
    prisma.evidenceSpan.count({
      where: {
        sourceRecord: { provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" } },
      },
    }),
  ]);

  const empiricalRuns = runs.filter(
    (r) => r.source.sourceKey !== "SYNTHETIC_HARNESS"
  );
  const rawAttempted = empiricalRuns.reduce(
    (acc, r) => acc + r.recordsAttempted,
    0
  );
  const rawRejected = empiricalRuns.reduce(
    (acc, r) => acc + r.recordsRejected,
    0
  );
  const runLoggedDuplicates = empiricalRuns.reduce(
    (acc, r) => acc + r.analyticalDuplicateCount,
    0
  );
  const recordsAcceptedInRuns = empiricalRuns.reduce(
    (acc, r) => acc + r.recordsAccepted,
    0
  );
  const persistedDuplicateLinks = Math.max(0, totalOccurrences - totalRecords);
  const eligibleActiveRecords = Math.max(
    0,
    totalRecords - excludedRecords - tombstonedRecords
  );

  const repeatCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  const frictionCounts: Record<string, number> = {};
  const sentimentCounts: Record<string, number> = {};
  const journeyStageCounts: Record<string, number> = {};
  const reviewStatusCounts: Record<string, number> = {};

  for (const c of classifications) {
    repeatCounts[c.reportedRepeatBehavior] =
      (repeatCounts[c.reportedRepeatBehavior] ?? 0) + 1;
    reviewStatusCounts[c.reviewStatus] =
      (reviewStatusCounts[c.reviewStatus] ?? 0) + 1;
    const tags = Array.isArray(c.aspectTagsJson)
      ? (c.aspectTagsJson as any[])
      : [];
    for (const t of tags) {
      if (t.serviceCategory) {
        categoryCounts[t.serviceCategory] =
          (categoryCounts[t.serviceCategory] ?? 0) + 1;
      }
      if (t.frictionCategory) {
        frictionCounts[t.frictionCategory] =
          (frictionCounts[t.frictionCategory] ?? 0) + 1;
      }
      if (t.aspectSentiment) {
        sentimentCounts[t.aspectSentiment] =
          (sentimentCounts[t.aspectSentiment] ?? 0) + 1;
      }
      if (t.journeyStage) {
        journeyStageCounts[t.journeyStage] =
          (journeyStageCounts[t.journeyStage] ?? 0) + 1;
      }
    }
  }

  // Real time & storefront metadata coverage from SourceOccurrence
  const monthlyMap: Record<string, number> = {};
  const quarterlyMap: Record<string, number> = {};
  const yearlyMap: Record<string, number> = {};
  const storefrontCounts: Record<string, number> = {};
  let withCountryCount = 0;
  let withLanguageCount = 0;
  let withRatingCount = 0;
  let minPublishedAt: Date | null = null;
  let maxPublishedAt: Date | null = null;

  for (const occ of occurrenceTimestamps) {
    const meta = occ.platformMetadataJson as Record<string, unknown> | null;
    if (meta && typeof meta === "object") {
      const c =
        typeof meta.country === "string"
          ? meta.country
          : typeof meta.storefront === "string"
            ? meta.storefront
            : null;
      if (c) {
        withCountryCount += 1;
        storefrontCounts[c.toUpperCase()] =
          (storefrontCounts[c.toUpperCase()] ?? 0) + 1;
      }
      if (typeof meta.language === "string" && meta.language) {
        withLanguageCount += 1;
      }
      if (typeof meta.rating === "number") {
        withRatingCount += 1;
      }
    }

    const dt = occ.publishedAt ?? occ.collectedAt;
    if (!dt) continue;
    const d = new Date(dt);
    if (Number.isNaN(d.getTime())) continue;
    if (occ.publishedAt) {
      if (!minPublishedAt || d < minPublishedAt) minPublishedAt = d;
      if (!maxPublishedAt || d > maxPublishedAt) maxPublishedAt = d;
    }
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const q = Math.floor(d.getUTCMonth() / 3) + 1;

    const monthKey = `${y}-${m}`;
    const quarterKey = `${y}-Q${q}`;
    const yearKey = `${y}`;

    monthlyMap[monthKey] = (monthlyMap[monthKey] ?? 0) + 1;
    quarterlyMap[quarterKey] = (quarterlyMap[quarterKey] ?? 0) + 1;
    yearlyMap[yearKey] = (yearlyMap[yearKey] ?? 0) + 1;
  }

  const toSortedSeries = (map: Record<string, number>, limit?: number) => {
    const entries = Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, count]) => ({ period, count }));
    return limit ? entries.slice(-limit) : entries;
  };

  const pendingReviewCount =
    (reviewStatusCounts["PENDING_REVIEW"] ?? 0) +
    (reviewStatusCounts["REQUIRES_HUMAN_REVIEW"] ?? 0);

  let aiCandidateCount = 0;
  let deterministicFallbackCount = 0;
  let offlineHeuristicCount = 0;
  for (const c of classifications) {
    if (c.classificationSource === "AI_CANDIDATE") aiCandidateCount += 1;
    else if (c.classificationSource === "OFFLINE_HEURISTIC") offlineHeuristicCount += 1;
    else deterministicFallbackCount += 1;
  }

  return {
    funnel: {
      rawAttempted,
      retrievalFailures: runs.filter((r) => r.runStatus.startsWith("FAILED"))
        .length,
      recordsParsed: rawAttempted - rawRejected,
      recordsAcceptedInRuns,
      uniqueSourceRecords: totalRecords,
      totalOccurrences,
      duplicatesRemoved: runLoggedDuplicates,
      persistedDuplicateLinks,
      shortOrExcludedTotal: excludedRecords,
      instaHelpExcluded,
      tombstonedRecords,
      eligibleActiveRecords,
      ucSpecificCount,
      contextualCount,
      classifiedCount: classifications.length,
      aiCandidateCount,
      deterministicFallbackCount,
      offlineHeuristicCount,
      syntheticScenarioCount: SYNTHETIC_SCENARIO_LIBRARY.length,
      evidenceSpanCount,
      unclassifiedEligibleRecords: Math.max(
        0,
        eligibleActiveRecords - classifications.length
      ),
      classificationCoveragePct:
        eligibleActiveRecords > 0
          ? Number(
              ((classifications.length / eligibleActiveRecords) * 100).toFixed(2)
            )
          : 0,
      humanReviewCoveragePct:
        classifications.length > 0
          ? Number(((humanReviews / classifications.length) * 100).toFixed(2))
          : 0,
      duplicateRatePct:
        totalOccurrences > 0
          ? Number(
              ((persistedDuplicateLinks / totalOccurrences) * 100).toFixed(2)
            )
          : 0,
      collectionSuccessRatePct:
        empiricalRuns.length > 0
          ? Number(
              (
                (empiricalRuns.filter((r) => !r.runStatus.startsWith("FAILED"))
                  .length /
                  empiricalRuns.length) *
                100
              ).toFixed(1)
            )
          : 0,
      pendingReviewCount,
      explicitRepeatAccounts:
        repeatCounts["REPEAT_BOOKING_EXPLICITLY_REPORTED"] ?? 0,
      explicitNonReturnAccounts:
        repeatCounts["EXPLICIT_NON_RETURN_REPORTED"] ?? 0,
      explicitSwitchingAccounts:
        repeatCounts["ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED"] ?? 0,
      unknownSubsequentBehavior:
        (repeatCounts["NO_REPEAT_INFORMATION"] ?? 0) +
        (repeatCounts["AMBIGUOUS_BEHAVIOR"] ?? 0),
      humanReviewedCount: humanReviews,
      themesCount,
      validatedThemesCount,
      insightsCount,
      opportunitiesCount,
      experimentsCount,
      goldenSetCount: goldenCount,
      evaluationRunsCount: evalRuns,
    },
    reconciliation: {
      historicalClaimStatus: "UNRECONCILED",
      historicalClaimNote:
        "Historical ~15,000 figure cannot be verified from PostgreSQL collection logs. Verified empirical SourceCollectionRun recordsAttempted sum is " +
        `${rawAttempted} (${recordsAcceptedInRuns} newly accepted + ${runLoggedDuplicates} run-logged analytical duplicates). Persisted database holds ${totalOccurrences} SourceOccurrences linking to ${totalRecords} unique SourceRecords (${persistedDuplicateLinks} multi-occurrence duplicate links), ${excludedRecords} excluded records, and ${eligibleActiveRecords} eligible active records.`,
      dateRange: {
        minPublishedAt: minPublishedAt ? minPublishedAt.toISOString() : null,
        maxPublishedAt: maxPublishedAt ? maxPublishedAt.toISOString() : null,
      },
      geographyCoverage: {
        status: withCountryCount > 0 ? "PARTIAL" : "UNAVAILABLE",
        withCountryCount,
        withLanguageCount,
        withRatingCount,
        totalOccurrences,
        note:
          withCountryCount > 0
            ? `${withCountryCount} of ${totalOccurrences} occurrences include storefront/country metadata; remaining legacy occurrences have empty metadata.`
            : "Country and city fields are not populated in SourceOccurrence.platformMetadataJson for ingested public records; locations are not inferred.",
      },
    },
    storefrontCounts,
    timeCoverage: {
      monthly: toSortedSeries(monthlyMap, 24),
      quarterly: toSortedSeries(quarterlyMap, 16),
      yearly: toSortedSeries(yearlyMap),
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
      sentiment: sentimentCounts,
      journeyStage: journeyStageCounts,
      reviewStatus: reviewStatusCounts,
    },
    recentRuns: runs.slice(0, 25).map((r) => ({
      id: r.id,
      sourceKey: r.source.sourceKey,
      startedAt: r.startedAt,
      finishedAt: r.completedAt,
      runStatus: r.runStatus,
      recordsAttempted: r.recordsAttempted,
      recordsAccepted: r.recordsAccepted,
      recordsRejected: r.recordsRejected,
      duplicatesLinked: r.analyticalDuplicateCount,
      errorSummary: r.failureReason,
    })),
  };
  });
}
