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
  sourceKey: SourceKey | string;
  rawText: string;
  sourceUrl?: string | null;
  authorHandle?: string | null;
  rating?: number | null;
  city?: string | null;
  country?: string | null;
  language?: string | null;
  platformMetadata?: Record<string, unknown> | null;
  publishedAt?: Date | string | null;
  accessedAt?: Date | string | null;
  contextNote?: string | null;
  manuallyInspected?: boolean;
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

function getSourceDisplayName(sourceKey: string): string {
  const labels: Record<string, string> = {
    GOOGLE_PLAY: "Google Play Store Reviews",
    APP_STORE: "Apple App Store Reviews",
    REDDIT: "Reddit Public Discussions",
    TWITTER_X: "X / Twitter Public Posts",
    CONSUMER_FORUM: "Public Consumer Complaint Forum",
    YOUTUBE_COMMENTS: "YouTube Public Comments",
    DISCOVERY_INTERVIEW: "Primary Discovery Interview",
    MVP_USABILITY_TEST: "MVP Usability Test",
    SYNTHETIC_HARNESS: "Synthetic Test Harness",
    OTHER: "Other Public Source",
  };
  return labels[sourceKey] ?? sourceKey;
}

function getAttributionTier(sourceKey: string): string {
  if (sourceKey === "DISCOVERY_INTERVIEW" || sourceKey === "MVP_USABILITY_TEST") {
    return "FIRST_PARTY_RESEARCH";
  }
  if (sourceKey === "GOOGLE_PLAY" || sourceKey === "APP_STORE") {
    return "THIRD_PARTY_DISTRIBUTION";
  }
  if (
    sourceKey === "REDDIT" ||
    sourceKey === "TWITTER_X" ||
    sourceKey === "CONSUMER_FORUM" ||
    sourceKey === "YOUTUBE_COMMENTS"
  ) {
    return "THIRD_PARTY_COMMUNITY";
  }
  return "UNRECOGNIZED_EXTERNAL";
}

function getAccessMethod(sourceKey: string): string {
  if (sourceKey === "DISCOVERY_INTERVIEW" || sourceKey === "MVP_USABILITY_TEST") {
    return "MANUAL_RESEARCH_LOG";
  }
  if (sourceKey === "SYNTHETIC_HARNESS") return "INTERNAL_TEST";
  if (sourceKey === "APP_STORE") return "ITUNES_RSS";
  if (sourceKey === "GOOGLE_PLAY") return "PUBLIC_HTML_FEED";
  return "MANUAL_RESEARCH_LOG";
}

export async function ingestFeedbackBatch(
  inputs: IngestionRecordInput[],
  options: {
    sourceKey: SourceKey | string;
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

  let flaggedIncomplete = 0;
  let rejectedCount = 0;

  interface PreparedItem {
    item: IngestionRecordInput;
    sanitizedContent: string;
    contentHash: string;
    rawContentSha256: string;
    completeness: { isFlagged: boolean; reason?: string | null };
    canonicalUrl: string | null;
    authorPseudonym: string | null;
    validPublishedAt: Date | null;
    validAccessedAt: Date;
    languageCode: string;
    provenanceTier: ProvenanceTier;
    domainScope: DomainScope;
    researcherVerificationStatus: string;
  }

  const prepared: PreparedItem[] = [];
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
    if (completeness.isFlagged) flaggedIncomplete += 1;

    const canonicalUrl = item.sourceUrl ? normalizeCanonicalUrl(item.sourceUrl) : null;
    const authorPseudonym = item.authorHandle
      ? createSourceScopedPseudonym(item.sourceKey, item.authorHandle)
      : null;

    const publishedAt = item.publishedAt ? new Date(item.publishedAt) : null;
    const accessedAt = item.accessedAt ? new Date(item.accessedAt) : new Date();
    const validPublishedAt =
      publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null;
    const validAccessedAt =
      accessedAt && !Number.isNaN(accessedAt.getTime()) ? accessedAt : new Date();

    const langInfo = detectLanguage(sanitizedContent);
    const provenanceTier: ProvenanceTier = item.isSyntheticFixture
      ? "SYNTHETIC_TEST_FIXTURE"
      : (item.provenanceTier ?? defaultProvenance);
    const domainScope = item.domainScope ?? "URBAN_COMPANY_SPECIFIC";
    const researcherVerificationStatus =
      provenanceTier === "VERIFIED_PUBLIC" ||
      provenanceTier === "GENUINE_INTERVIEW_NOTE"
        ? "VERIFIED_BY_RESEARCHER"
        : provenanceTier === "SYNTHETIC_TEST_FIXTURE"
          ? "NOT_APPLICABLE"
          : "UNREVIEWED";

    prepared.push({
      item,
      sanitizedContent,
      contentHash,
      rawContentSha256,
      completeness,
      canonicalUrl,
      authorPseudonym,
      validPublishedAt,
      validAccessedAt,
      languageCode: langInfo.languageCode,
      provenanceTier,
      domainScope,
      researcherVerificationStatus,
    });
  }

  // Batch lookup existing SourceRecords by contentHash (in chunks of 500)
  const uniqueHashes = Array.from(new Set(prepared.map((p) => p.contentHash)));
  const existingByHash = new Map<string, string>();
  for (let i = 0; i < uniqueHashes.length; i += 500) {
    const chunk = uniqueHashes.slice(i, i + 500);
    const found = await prisma.sourceRecord.findMany({
      where: { contentHash: { in: chunk } },
      select: { id: true, contentHash: true },
    });
    for (const r of found) existingByHash.set(r.contentHash, r.id);
  }

  // Create new SourceRecords for unseen hashes
  const newRecordPayloads: Array<{
    contentHash: string;
    rawContentSha256: string;
    sanitizedContent: string;
    language: string;
    domainScope: string;
    provenanceTier: string;
    researcherVerificationStatus: string;
    isExcludedFromAnalysis: boolean;
    exclusionReason: string | null;
  }> = [];
  const queuedNewHashes = new Set<string>();

  for (const p of prepared) {
    if (!existingByHash.has(p.contentHash) && !queuedNewHashes.has(p.contentHash)) {
      queuedNewHashes.add(p.contentHash);
      newRecordPayloads.push({
        contentHash: p.contentHash,
        rawContentSha256: p.rawContentSha256,
        sanitizedContent: p.sanitizedContent,
        language: p.languageCode,
        domainScope: p.domainScope,
        provenanceTier: p.provenanceTier,
        researcherVerificationStatus: p.researcherVerificationStatus,
        isExcludedFromAnalysis: p.completeness.isFlagged,
        exclusionReason: p.completeness.reason ?? null,
      });
    }
  }

  for (let i = 0; i < newRecordPayloads.length; i += 500) {
    await prisma.sourceRecord.createMany({
      data: newRecordPayloads.slice(i, i + 500),
      skipDuplicates: true,
    });
  }

  // Fetch IDs for newly created hashes
  const newHashList = Array.from(queuedNewHashes);
  for (let i = 0; i < newHashList.length; i += 500) {
    const found = await prisma.sourceRecord.findMany({
      where: { contentHash: { in: newHashList.slice(i, i + 500) } },
      select: { id: true, contentHash: true },
    });
    for (const r of found) existingByHash.set(r.contentHash, r.id);
  }

  const insertedRecords = newRecordPayloads.length;
  const duplicateOccurrencesLinked = prepared.length - insertedRecords;

  // Create SourceOccurrences in batch with persisted platformMetadataJson
  const occurrencePayloads = prepared.map((p) => {
    const sourceRecordId = existingByHash.get(p.contentHash)!;
    const meta: Record<string, unknown> = {
      ...(p.item.platformMetadata ?? {}),
      ...(p.item.country ? { country: p.item.country.toLowerCase() } : {}),
      language: p.item.language ?? "en",
      ...(typeof p.item.rating === "number" ? { rating: p.item.rating } : {}),
      ...(p.item.city ? { city: p.item.city } : {}),
      ...(p.validPublishedAt
        ? { reviewDate: p.validPublishedAt.toISOString() }
        : {}),
      ...(p.item.contextNote ? { contextNote: p.item.contextNote } : {}),
    };
    return {
      sourceId: source.id,
      collectionRunId: run.id,
      sourceRecordId,
      sourceUrl: p.canonicalUrl ?? p.item.sourceUrl ?? null,
      externalRecordId: p.item.externalId ?? null,
      authorPseudonym: p.authorPseudonym,
      publishedAt: p.validPublishedAt,
      publicationDateStatus: p.validPublishedAt ? "EXACT_TIMESTAMP" : "UNKNOWN_DATE",
      collectedAt: p.validAccessedAt,
      platformMetadataJson: meta as object,
      verificationMethod: p.item.manuallyInspected ? "RESEARCHER_CONFIRMED" : "UNVERIFIED",
      verificationStatus:
        p.provenanceTier === "VERIFIED_PUBLIC" || p.provenanceTier === "GENUINE_INTERVIEW_NOTE"
          ? "VERIFIED"
          : p.provenanceTier === "SYNTHETIC_TEST_FIXTURE"
            ? "NOT_APPLICABLE"
            : "UNVERIFIED_CANDIDATE",
    };
  });

  for (let i = 0; i < occurrencePayloads.length; i += 500) {
    await prisma.sourceOccurrence.createMany({
      data: occurrencePayloads.slice(i, i + 500),
      skipDuplicates: true,
    });
  }

  const createdOccurrences = await prisma.sourceOccurrence.findMany({
    where: { collectionRunId: run.id },
    select: { id: true, sourceRecordId: true },
  });

  const recordIds = prepared.map((p) => existingByHash.get(p.contentHash)!);
  const occurrenceIds = createdOccurrences.map((o) => o.id);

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
