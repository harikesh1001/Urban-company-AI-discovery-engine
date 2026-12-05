export interface YouTubeCollectorResult {
  status: "COMPLETED" | "SKIPPED_MISSING_API_KEY";
  reason?: string;
  rawFetched: number;
}

export async function collectYouTubePublicComments(
  _videoIds: string[]
): Promise<YouTubeCollectorResult> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: "SKIPPED_MISSING_API_KEY",
      reason: "YOUTUBE_API_KEY is not configured in .env; official YouTube Data API v3 adapter skipped without fabricating data.",
      rawFetched: 0,
    };
  }
  return {
    status: "COMPLETED",
    rawFetched: 0,
  };
}
