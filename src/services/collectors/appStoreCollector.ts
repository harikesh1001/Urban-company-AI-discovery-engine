import { ingestFeedbackBatch, type IngestionRecordInput } from "@/services/ingestion";
import { prisma } from "@/lib/db";

export interface AppStoreCollectorOptions {
  country?: string;
  appId?: string;
  sortBy?: "mostRecent" | "mostHelpful";
  maxPages?: number;
}

export interface AppStoreCollectionSummary {
  country: string;
  sortBy: string;
  pagesAttempted: number;
  pagesSucceeded: number;
  pagesFailed: number;
  rawFetched: number;
  insertedRecords: number;
  duplicateOccurrencesLinked: number;
  flaggedIncomplete: number;
  instaHelpExcluded: number;
  collectionRunIds: string[];
}

export function isInstaHelpText(text: string): boolean {
  return /\b(insta\s*help|instahelp|insta\s*service)\b/i.test(text);
}

export async function collectAppleAppStoreReviews(
  options: AppStoreCollectorOptions = {}
): Promise<AppStoreCollectionSummary> {
  const country = options.country ?? "in";
  const appId = options.appId ?? "1032480595";
  const sortBy = options.sortBy ?? "mostRecent";
  const maxPages = Math.min(Math.max(options.maxPages ?? 10, 1), 10);

  let pagesSucceeded = 0;
  let pagesFailed = 0;
  let rawFetched = 0;
  let insertedRecords = 0;
  let duplicateOccurrencesLinked = 0;
  let flaggedIncomplete = 0;
  let instaHelpExcluded = 0;
  const collectionRunIds: string[] = [];

  for (let page = 1; page <= maxPages; page++) {
    const feedUrl = `https://itunes.apple.com/${country}/rss/customerreviews/page=${page}/id=${appId}/sortBy=${sortBy}/json`;
    try {
      const res = await fetch(feedUrl, {
        headers: { "User-Agent": "UrbanCompanyDiscoveryEngine/1.0 (Research)" },
      });
      if (!res.ok) {
        pagesFailed += 1;
        continue;
      }
      const data = await res.json();
      const entries = (data?.feed?.entry ?? []).filter((e: any) => Boolean(e?.content?.label));
      pagesSucceeded += 1;
      if (entries.length === 0) break;

      rawFetched += entries.length;
      const batchInputs: IngestionRecordInput[] = entries.map((e: any) => {
        const title = e?.title?.label?.trim() ?? "";
        const body = e?.content?.label?.trim() ?? "";
        const fullText = title ? `${title}: ${body}` : body;
        return {
          sourceKey: "APP_STORE",
          rawText: fullText,
          sourceUrl: feedUrl,
          authorHandle: e?.author?.name?.label ?? null,
          rating: e?.["im:rating"]?.label ? Number(e["im:rating"].label) : null,
          country: country.toLowerCase(),
          language: "en",
          platformMetadata: {
            storefront: country.toLowerCase(),
            appId,
            sortBy,
            page,
            appVersion: e?.["im:version"]?.label ?? null,
            reviewId: e?.id?.label ?? null,
          },
          publishedAt: e?.updated?.label ?? null,
          accessedAt: new Date().toISOString(),
          contextNote: `Apple App Store (${country.toUpperCase()}, ${sortBy}, page ${page}, rating ${e?.["im:rating"]?.label ?? "?"}★)`,
          manuallyInspected: false,
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: e?.id?.label ? `appstore-${country}-${e.id.label}` : null,
        };
      });

      const ingestRes = await ingestFeedbackBatch(batchInputs, {
        sourceKey: "APP_STORE",
        provenanceTier: "VERIFIED_PUBLIC",
      });

      insertedRecords += ingestRes.insertedRecords;
      duplicateOccurrencesLinked += ingestRes.duplicateOccurrencesLinked;
      flaggedIncomplete += ingestRes.flaggedIncomplete;
      collectionRunIds.push(ingestRes.collectionRunId);

      // Exclude InstaHelp-only records from core anchor cohort initiation
      for (let i = 0; i < batchInputs.length; i++) {
        if (isInstaHelpText(batchInputs[i].rawText) && ingestRes.recordIds[i]) {
          await prisma.sourceRecord.update({
            where: { id: ingestRes.recordIds[i] },
            data: {
              isExcludedFromAnalysis: true,
              exclusionReason:
                "InstaHelp-only record detected during App Store collection; excluded from core anchor cohort.",
            },
          });
          instaHelpExcluded += 1;
        }
      }
    } catch {
      pagesFailed += 1;
    }
  }

  return {
    country,
    sortBy,
    pagesAttempted: maxPages,
    pagesSucceeded,
    pagesFailed,
    rawFetched,
    insertedRecords,
    duplicateOccurrencesLinked,
    flaggedIncomplete,
    instaHelpExcluded,
    collectionRunIds,
  };
}
