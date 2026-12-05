import { ingestFeedbackBatch, type IngestionRecordInput } from "@/services/ingestion";
import { isInstaHelpText } from "@/services/collectors/appStoreCollector";
import { prisma } from "@/lib/db";

export const DEFAULT_REDDIT_SUBREDDITS = [
  "india",
  "bangalore",
  "delhi",
  "mumbai",
] as const;

export interface RedditCollectorOptions {
  subreddits?: string[];
  query?: string;
  limitPerSubreddit?: number;
  minPublishedAfter?: string;
}

export interface RedditCollectionSummary {
  status:
    | "COMPLETED"
    | "SKIPPED_MISSING_CREDENTIALS"
    | "FAILED_API_RESTRICTED";
  reason?: string;
  subredditsAttempted: string[];
  rawFetched: number;
  insertedRecords: number;
  duplicateOccurrencesLinked: number;
  instaHelpExcluded: number;
  collectionRunId: string | null;
}

function isRelevantUrbanCompanyPost(text: string): boolean {
  return /\b(urban\s*company|urbanclap|uc\b|home\s*service|ac\s*service|deep\s*clean|salon\s*at\s*home)\b/i.test(
    text
  );
}

async function fetchRedditOAuthToken(
  clientId: string,
  clientSecret: string,
  userAgent: string
): Promise<string | null> {
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch("https://www.reddit.com/api/v1/access_token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": userAgent,
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) return null;
  const data = await res.json();
  return typeof data?.access_token === "string" ? data.access_token : null;
}

export async function collectRedditDiscussions(
  options: RedditCollectorOptions = {}
): Promise<RedditCollectionSummary> {
  const subreddits = options.subreddits?.length
    ? options.subreddits
    : [...DEFAULT_REDDIT_SUBREDDITS];
  const query = options.query ?? "Urban Company OR UrbanClap";
  const limit = Math.min(Math.max(options.limitPerSubreddit ?? 25, 1), 100);
  const minDate = options.minPublishedAfter
    ? new Date(options.minPublishedAfter)
    : null;

  const clientId = process.env.REDDIT_CLIENT_ID?.trim();
  const clientSecret = process.env.REDDIT_CLIENT_SECRET?.trim();
  const userAgent =
    process.env.REDDIT_USER_AGENT?.trim() ||
    "UrbanCompanyDiscoveryEngine/1.0 (AcademicResearch)";

  if (!clientId || !clientSecret) {
    return {
      status: "SKIPPED_MISSING_CREDENTIALS",
      reason:
        "Official Reddit API credentials (REDDIT_CLIENT_ID / REDDIT_CLIENT_SECRET) are not configured. Retaining manual research intake without bypassing API restrictions.",
      subredditsAttempted: subreddits,
      rawFetched: 0,
      insertedRecords: 0,
      duplicateOccurrencesLinked: 0,
      instaHelpExcluded: 0,
      collectionRunId: null,
    };
  }

  try {
    const token = await fetchRedditOAuthToken(clientId, clientSecret, userAgent);
    if (!token) {
      return {
        status: "FAILED_API_RESTRICTED",
        reason: "Unable to obtain official Reddit OAuth access token.",
        subredditsAttempted: subreddits,
        rawFetched: 0,
        insertedRecords: 0,
        duplicateOccurrencesLinked: 0,
        instaHelpExcluded: 0,
        collectionRunId: null,
      };
    }

    const batchInputs: IngestionRecordInput[] = [];

    for (const sub of subreddits) {
      // Respect Reddit API rate limit (~1 req/sec)
      await new Promise((r) => setTimeout(r, 1100));
      const url = new URL(`https://oauth.reddit.com/r/${sub}/search`);
      url.searchParams.set("q", query);
      url.searchParams.set("restrict_sr", "1");
      url.searchParams.set("sort", "new");
      url.searchParams.set("limit", String(limit));

      const res = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": userAgent,
        },
      });
      if (!res.ok) continue;
      const payload = await res.json();
      const children = Array.isArray(payload?.data?.children)
        ? payload.data.children
        : [];

      for (const child of children) {
        const post = child?.data;
        if (!post) continue;
        const title = String(post.title ?? "").trim();
        const body = String(post.selftext ?? "").trim();
        const combined = body ? `${title}\n\n${body}` : title;
        if (!combined || !isRelevantUrbanCompanyPost(combined)) continue;

        const pubDate =
          typeof post.created_utc === "number"
            ? new Date(post.created_utc * 1000)
            : null;
        if (minDate && pubDate && pubDate < minDate) continue;

        batchInputs.push({
          sourceKey: "REDDIT",
          rawText: combined,
          sourceUrl: post.permalink
            ? `https://www.reddit.com${post.permalink}`
            : `https://www.reddit.com/r/${sub}`,
          authorHandle: post.author ?? null,
          country: "in",
          language: "en",
          platformMetadata: {
            subreddit: sub,
            postId: post.id,
            score: post.score ?? 0,
            numComments: post.num_comments ?? 0,
          },
          publishedAt: pubDate,
          accessedAt: new Date().toISOString(),
          contextNote: `Reddit OAuth r/${sub} (score=${post.score ?? 0})`,
          manuallyInspected: false,
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: post.id ? `reddit-${sub}-${post.id}` : null,
        });
      }
    }

    if (batchInputs.length === 0) {
      return {
        status: "COMPLETED",
        subredditsAttempted: subreddits,
        rawFetched: 0,
        insertedRecords: 0,
        duplicateOccurrencesLinked: 0,
        instaHelpExcluded: 0,
        collectionRunId: null,
      };
    }

    const ingestRes = await ingestFeedbackBatch(batchInputs, {
      sourceKey: "REDDIT",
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
            "InstaHelp-only record detected during Reddit collection; excluded from core anchor cohort.",
        },
      });
      instaHelpExcluded = upd.count;
    }

    return {
      status: "COMPLETED",
      subredditsAttempted: subreddits,
      rawFetched: batchInputs.length,
      insertedRecords: ingestRes.insertedRecords,
      duplicateOccurrencesLinked: ingestRes.duplicateOccurrencesLinked,
      instaHelpExcluded,
      collectionRunId: ingestRes.collectionRunId,
    };
  } catch (err) {
    return {
      status: "FAILED_API_RESTRICTED",
      reason:
        err instanceof Error ? err.message : "Reddit official API request failed",
      subredditsAttempted: subreddits,
      rawFetched: 0,
      insertedRecords: 0,
      duplicateOccurrencesLinked: 0,
      instaHelpExcluded: 0,
      collectionRunId: null,
    };
  }
}
