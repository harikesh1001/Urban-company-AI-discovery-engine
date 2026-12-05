import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import {
  runMultiMarketCollection,
  SUPPORTED_STOREFRONT_MARKETS,
} from "@/services/collectors/multiMarketCollector";
import { collectRedditDiscussions } from "@/services/collectors/redditCollector";
import { collectYouTubePublicComments } from "@/services/collectors/youtubeCollector";

const CollectRequestSchema = z.object({
  adapter: z.enum(["MULTI_MARKET", "REDDIT", "YOUTUBE"]),
  markets: z.array(z.enum(SUPPORTED_STOREFRONT_MARKETS)).optional(),
  previewOnly: z.boolean().default(true),
  appStoreMaxPages: z.number().int().min(1).max(5).optional(),
  googlePlayNum: z.number().int().min(10).max(250).optional(),
  videoIds: z.array(z.string().min(3)).optional(),
});

export async function GET() {
  const preview = await runMultiMarketCollection({
    markets: ["in", "ae", "sg"],
    previewOnly: true,
    appStoreMaxPages: 2,
    googlePlayNum: 100,
  });

  return NextResponse.json({
    multiMarketPreview: preview,
    redditConfigured: Boolean(
      process.env.REDDIT_CLIENT_ID?.trim() &&
        process.env.REDDIT_CLIENT_SECRET?.trim()
    ),
    youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
  });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const parsed = CollectRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid collection request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.adapter === "MULTI_MARKET") {
      const result = await runMultiMarketCollection({
        markets: parsed.data.markets ?? ["in", "ae", "sg"],
        previewOnly: parsed.data.previewOnly,
        appStoreMaxPages: parsed.data.appStoreMaxPages,
        googlePlayNum: parsed.data.googlePlayNum,
      });
      return NextResponse.json({ result });
    }

    if (parsed.data.adapter === "REDDIT") {
      const result = await collectRedditDiscussions();
      return NextResponse.json({ result });
    }

    const result = await collectYouTubePublicComments({
      videoIds: parsed.data.videoIds ?? [],
    });
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json(
      { error: "Collection request failed" },
      { status: 500 }
    );
  }
}
