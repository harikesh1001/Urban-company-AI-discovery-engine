import { ingestFeedbackBatch, type IngestionRecordInput } from "@/services/ingestion";
import { isInstaHelpText } from "@/services/collectors/appStoreCollector";
import { prisma } from "@/lib/db";

export interface YouTubeCollectorOptions {
  videoIds?: string[];
  maxCommentsPerVideo?: number;
}

export interface YouTubeCollectorResult {
  status: "COMPLETED" | "SKIPPED_MISSING_API_KEY" | "SKIPPED_NO_VIDEOS" | "FAILED_API";
  reason?: string;
  rawFetched: number;
  insertedRecords: number;
  duplicateOccurrencesLinked: number;
  instaHelpExcluded: number;
  collectionRunIds: string[];
}

export async function collectYouTubePublicComments(
  optionsOrVideoIds: YouTubeCollectorOptions | string[] = {}
): Promise<YouTubeCollectorResult> {
  const options: YouTubeCollectorOptions = Array.isArray(optionsOrVideoIds)
    ? { videoIds: optionsOrVideoIds }
    : optionsOrVideoIds;

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: "SKIPPED_MISSING_API_KEY",
      reason:
        "YOUTUBE_API_KEY is not configured; official YouTube Data API v3 adapter skipped without fabricating data.",
      rawFetched: 0,
      insertedRecords: 0,
      duplicateOccurrencesLinked: 0,
      instaHelpExcluded: 0,
      collectionRunIds: [],
    };
  }

  const videoIds = (options.videoIds ?? []).filter((v) => v.trim().length > 0);
  if (videoIds.length === 0) {
    return {
      status: "SKIPPED_NO_VIDEOS",
      reason: "No YouTube videoIds provided for comment collection.",
      rawFetched: 0,
      insertedRecords: 0,
      duplicateOccurrencesLinked: 0,
      instaHelpExcluded: 0,
      collectionRunIds: [],
    };
  }

  const maxResults = Math.min(Math.max(options.maxCommentsPerVideo ?? 50, 1), 100);
  const batchInputs: IngestionRecordInput[] = [];

  try {
    for (const videoId of videoIds) {
      const url = new URL("https://www.googleapis.com/youtube/v3/commentThreads");
      url.searchParams.set("part", "snippet");
      url.searchParams.set("videoId", videoId);
      url.searchParams.set("maxResults", String(maxResults));
      url.searchParams.set("textFormat", "plainText");
      url.searchParams.set("key", apiKey);

      const res = await fetch(url.toString());
      if (!res.ok) continue;
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : [];

      for (const item of items) {
        const snippet = item?.snippet?.topLevelComment?.snippet;
        const text = String(snippet?.textDisplay ?? "").trim();
        if (!text) continue;
        batchInputs.push({
          sourceKey: "YOUTUBE_COMMENTS",
          rawText: text,
          sourceUrl: `https://www.youtube.com/watch?v=${videoId}&lc=${item.id}`,
          authorHandle: snippet?.authorDisplayName ?? null,
          language: "en",
          platformMetadata: {
            videoId,
            commentId: item.id,
            likeCount: snippet?.likeCount ?? 0,
          },
          publishedAt: snippet?.publishedAt ?? null,
          accessedAt: new Date().toISOString(),
          contextNote: `YouTube Data API v3 comment on video ${videoId}`,
          manuallyInspected: false,
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: `yt-${videoId}-${item.id}`,
        });
      }
    }

    if (batchInputs.length === 0) {
      return {
        status: "COMPLETED",
        rawFetched: 0,
        insertedRecords: 0,
        duplicateOccurrencesLinked: 0,
        instaHelpExcluded: 0,
        collectionRunIds: [],
      };
    }

    const ingestRes = await ingestFeedbackBatch(batchInputs, {
      sourceKey: "YOUTUBE_COMMENTS",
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
            "InstaHelp-only record detected during YouTube collection; excluded from core anchor cohort.",
        },
      });
      instaHelpExcluded = upd.count;
    }

    return {
      status: "COMPLETED",
      rawFetched: batchInputs.length,
      insertedRecords: ingestRes.insertedRecords,
      duplicateOccurrencesLinked: ingestRes.duplicateOccurrencesLinked,
      instaHelpExcluded,
      collectionRunIds: [ingestRes.collectionRunId],
    };
  } catch (err) {
    return {
      status: "FAILED_API",
      reason: err instanceof Error ? err.message : "YouTube Data API v3 call failed",
      rawFetched: 0,
      insertedRecords: 0,
      duplicateOccurrencesLinked: 0,
      instaHelpExcluded: 0,
      collectionRunIds: [],
    };
  }
}
