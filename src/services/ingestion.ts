import { prisma } from "@/lib/db";
import {
  checkRecordCompleteness,
  computeContentHash,
  computeRawIntegritySha256,
  createSourceScopedPseudonym,
  detectLanguage,
  normalizeCanonicalUrl,
  sanitizePii,
} from "@/lib/deduplication";
import type {
  DomainScope,
  ProvenanceTier,
  SourceKey,
} from "@/types";

export interface IngestionRecordInput {
  sourceKey: SourceKey;
  rawText: string;
  sourceUrl?: string | null;
  authorHandle?: string | null;
  rating?: number | null;
  city?: string | null;
  publishedAt?: Date | string | null;
  provenanceTier?: ProvenanceTier;
  domainScope?: DomainScope;
  externalId?: string | null;
  isSyntheticFixture?: boolean;
}

export interface IngestionResult {
  collectionRunId: string;
  totalReceived: number;
  insertedRecords: number;
  duplicateOccurrencesLinked: number;
  flaggedIncomplete: number;
  rejectedCount: number;
  recordIds: string[];
  occurrenceIds: string[];
}

function getSourceDisplayName(sourceKey: SourceKey): string {
  const labels: Record<SourceKey, string> = {
    GOOGLE_PLAY: "Google Play Store Reviews",
    APP_STORE: "Apple App Store Reviews",
    REDDIT: "Reddit Public Discussions",
    TWITTER_X: "X / Twitter Public Posts",
    DISCOVERY_INTERVIEW: "Primary Discovery Interview",
    MVP_USABILITY_TEST: "MVP Usability Test",
    SYNTHETIC_HARNESS: "Synthetic Test Harness",
    OTHER: "Other Public Source",
  };
  return labels[sourceKey] ?? sourceKey;
}

function getAttributionTier(sourceKey: SourceKey): string {
  if (sourceKey === "DISCOVERY_INTERVIEW" || sourceKey === "MVP_USABILITY_TEST") {
    return "FIRST_PARTY_RESEARCH";
  }
  if (sourceKey === "GOOGLE_PLAY" || sourceKey === "APP_STORE") {
    return "THIRD_PARTY_DISTRIBUTION";
  }
  if (sourceKey === "REDDIT" || sourceKey === "TWITTER_X") {
    return "THIRD_PARTY_COMMUNITY";
  }
  return "UNRECOGNIZED_EXTERNAL";
}

function getAccessMethod(sourceKey: SourceKey): string {
  if (sourceKey === "DISCOVERY_INTERVIEW" || sourceKey === "MVP_USABILITY_TEST") {
    return "MANUAL_RESEARCH_LOG";
  }
  if (sourceKey === "SYNTHETIC_HARNESS") return "INTERNAL_TEST";
  return "PUBLIC_HTML_FEED";
}

export async function ingestFeedbackBatch(
  inputs: IngestionRecordInput[],
  options: {
    sourceKey: SourceKey;
    provenanceTier?: ProvenanceTier;
  }
): Promise<IngestionResult> {
  const defaultProvenance: ProvenanceTier =
    options.provenanceTier ?? "UNVERIFIED_PUBLIC_CANDIDATE";

  const source = await prisma.source.upsert({
    where: { sourceKey: options.sourceKey },
    update: {},
    create: {
      sourceKey: options.sourceKey,
      name: getSourceDisplayName(options.sourceKey),
      attributionTier: getAttributionTier(options.sourceKey),
      accessMethod: getAccessMethod(options.sourceKey),
      isActive: true,
    },
  });

  const run = await prisma.sourceCollectionRun.create({
    data: {
      sourceId: source.id,
      runStatus: "RUNNING",
      recordsAttempted: inputs.length,
    },
  });

  let insertedRecords = 0;
  let duplicateOccurrencesLinked = 0;
  let flaggedIncomplete = 0;
  let rejectedCount = 0;
  const recordIds: string[] = [];
  const occurrenceIds: string[] = [];

  for (const item of inputs) {
    const rawTrimmed = (item.rawText ?? "").trim();
    if (!rawTrimmed) {
      rejectedCount += 1;
      continue;
    }

    const sanitizedContent = sanitizePii(rawTrimmed);
    const contentHash = computeContentHash(sanitizedContent);
    const rawContentSha256 = computeRawIntegritySha256(rawTrimmed);
    const completeness = checkRecordCompleteness(sanitizedContent);
    if (completeness.isFlagged) {
      flaggedIncomplete += 1;
    }

    const canonicalUrl = item.sourceUrl
      ? normalizeCanonicalUrl(item.sourceUrl)
      : null;

    const authorPseudonym = item.authorHandle
      ? createSourceScopedPseudonym(item.sourceKey, item.authorHandle)
      : null;

    const publishedAt = item.publishedAt ? new Date(item.publishedAt) : null;
    const langInfo = detectLanguage(sanitizedContent);
    const provenanceTier: ProvenanceTier = item.isSyntheticFixture
      ? "SYNTHETIC_TEST_FIXTURE"
      : (item.provenanceTier ?? defaultProvenance);
    const domainScope = item.domainScope ?? "URBAN_COMPANY_SPECIFIC";

    let sourceRecord = await prisma.sourceRecord.findFirst({
      where: { contentHash },
    });

    if (!sourceRecord) {
      sourceRecord = await prisma.sourceRecord.create({
        data: {
          contentHash,
          rawContentSha256,
          sanitizedContent,
          language: langInfo.languageCode,
          domainScope,
          provenanceTier,
          isExcludedFromAnalysis: completeness.isFlagged,
          exclusionReason: completeness.reason,
        },
      });
      insertedRecords += 1;
    } else {
      duplicateOccurrencesLinked += 1;
    }

    const existingOccurrence = await prisma.sourceOccurrence.findFirst({
      where: {
        sourceId: source.id,
        sourceRecordId: sourceRecord.id,
        sourceUrl: canonicalUrl,
      },
    });

    if (!existingOccurrence) {
      const occurrence = await prisma.sourceOccurrence.create({
        data: {
          sourceId: source.id,
          collectionRunId: run.id,
          sourceRecordId: sourceRecord.id,
          sourceUrl: canonicalUrl ?? item.sourceUrl ?? null,
          externalRecordId: item.externalId ?? null,
          authorPseudonym,
          publishedAt:
            publishedAt && !Number.isNaN(publishedAt.getTime())
              ? publishedAt
              : null,
        },
      });
      occurrenceIds.push(occurrence.id);
    } else {
      occurrenceIds.push(existingOccurrence.id);
    }

    recordIds.push(sourceRecord.id);
  }

  await prisma.sourceCollectionRun.update({
    where: { id: run.id },
    data: {
      runStatus: "SUCCESS",
      completedAt: new Date(),
      recordsAccepted: insertedRecords,
      recordsRejected: rejectedCount,
      analyticalDuplicateCount: duplicateOccurrencesLinked,
      newOccurrenceCount: occurrenceIds.length,
    },
  });

  return {
    collectionRunId: run.id,
    totalReceived: inputs.length,
    insertedRecords,
    duplicateOccurrencesLinked,
    flaggedIncomplete,
    rejectedCount,
    recordIds,
    occurrenceIds,
  };
}
