import gplay from "google-play-scraper";
import { ingestFeedbackBatch, type IngestionRecordInput } from "@/services/ingestion";
import { isInstaHelpText } from "@/services/collectors/appStoreCollector";
import { prisma } from "@/lib/db";

export interface GooglePlayCollectorOptions {
  appId?: string;
  lang?: string;
  country?: string;
  sort?: "NEWEST" | "HELPFULNESS" | "RATING";
  num?: number;
}

export interface GooglePlayCollectionSummary {
  country: string;
  lang: string;
  sort: string;
  rawFetched: number;
  insertedRecords: number;
  duplicateOccurrencesLinked: number;
  flaggedIncomplete: number;
  instaHelpExcluded: number;
  collectionRunId: string | null;
  error?: string;
}

export async function collectGooglePlayReviews(
  options: GooglePlayCollectorOptions = {}
): Promise<GooglePlayCollectionSummary> {
  const appId = options.appId ?? "com.urbanclap.urbanclap";
  const lang = options.lang ?? "en";
  const country = options.country ?? "in";
  const sortKey = options.sort ?? "NEWEST";
  const num = Math.min(Math.max(options.num ?? 500, 10), 2500);

  const sortEnum = (gplay.sort as unknown as Record<string, number>)[sortKey] ?? 2;

  try {
    const response = await gplay.reviews({
      appId,
      lang,
      country,
      sort: sortEnum,
      num,
    });

    const reviews = response?.data ?? [];
    if (reviews.length === 0) {
      return {
        country,
        lang,
        sort: sortKey,
        rawFetched: 0,
        insertedRecords: 0,
        duplicateOccurrencesLinked: 0,
        flaggedIncomplete: 0,
        instaHelpExcluded: 0,
        collectionRunId: null,
      };
    }

    const batchInputs: IngestionRecordInput[] = reviews.map((r: any) => ({
      sourceKey: "GOOGLE_PLAY",
      rawText: (r.text ?? "").trim() || `Rating ${r.score} star`,
      sourceUrl: r.url ?? `https://play.google.com/store/apps/details?id=${appId}`,
      authorHandle: r.userName ?? null,
      rating: typeof r.score === "number" ? r.score : null,
      country: country.toLowerCase(),
      language: lang.toLowerCase(),
      platformMetadata: {
        storefront: country.toLowerCase(),
        appId,
        sort: sortKey,
        thumbsUp: r.thumbsUp ?? 0,
        appVersion: r.version ?? null,
        reviewId: r.id ?? null,
      },
      publishedAt: r.date ?? null,
      accessedAt: new Date().toISOString(),
      contextNote: `Google Play (${country.toUpperCase()}, ${sortKey}, ${r.score}★, thumbsUp=${r.thumbsUp ?? 0}, ver=${r.version ?? "unknown"})`,
      manuallyInspected: false,
      provenanceTier: "VERIFIED_PUBLIC",
      externalId: r.id ? `gplay-${country}-${r.id}` : null,
    }));

    const ingestRes = await ingestFeedbackBatch(batchInputs, {
      sourceKey: "GOOGLE_PLAY",
      provenanceTier: "VERIFIED_PUBLIC",
    });

    let instaHelpExcluded = 0;
    const instaIds: string[] = [];
    for (let i = 0; i < batchInputs.length; i++) {
      if (isInstaHelpText(batchInputs[i].rawText) && ingestRes.recordIds[i]) {
        instaIds.push(ingestRes.recordIds[i]);
      }
    }
    if (instaIds.length > 0) {
      const upd = await prisma.sourceRecord.updateMany({
        where: { id: { in: instaIds } },
        data: {
          isExcludedFromAnalysis: true,
          exclusionReason:
            "InstaHelp-only record detected during Google Play collection; excluded from core anchor cohort.",
        },
      });
      instaHelpExcluded = upd.count;
    }

    return {
      country,
      lang,
      sort: sortKey,
      rawFetched: reviews.length,
      insertedRecords: ingestRes.insertedRecords,
      duplicateOccurrencesLinked: ingestRes.duplicateOccurrencesLinked,
      flaggedIncomplete: ingestRes.flaggedIncomplete,
      instaHelpExcluded,
      collectionRunId: ingestRes.collectionRunId,
    };
  } catch (err) {
    return {
      country,
      lang,
      sort: sortKey,
      rawFetched: 0,
      insertedRecords: 0,
      duplicateOccurrencesLinked: 0,
      flaggedIncomplete: 0,
      instaHelpExcluded: 0,
      collectionRunId: null,
      error: err instanceof Error ? err.message : "Google Play collection failed",
    };
  }
}
