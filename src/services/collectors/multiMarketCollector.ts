import { collectAppleAppStoreReviews } from "./appStoreCollector";
import { collectGooglePlayReviews } from "./googlePlayCollector";

export const SUPPORTED_STOREFRONT_MARKETS = ["in", "ae", "sg"] as const;
export type StorefrontMarket = (typeof SUPPORTED_STOREFRONT_MARKETS)[number];

export interface MultiMarketConfig {
  markets: StorefrontMarket[];
  includeAppStore?: boolean;
  includeGooglePlay?: boolean;
  appStoreMaxPages?: number;
  googlePlayNum?: number;
  previewOnly?: boolean;
}

export interface MultiMarketPreviewPlan {
  mode: "PREVIEW_ONLY" | "EXECUTED";
  markets: StorefrontMarket[];
  plannedAdapters: Array<{
    market: StorefrontMarket;
    platform: "APP_STORE" | "GOOGLE_PLAY";
    maxItems: number;
  }>;
  results?: Array<{
    market: StorefrontMarket;
    platform: "APP_STORE" | "GOOGLE_PLAY";
    rawFetched: number;
    insertedRecords: number;
    duplicateOccurrencesLinked: number;
    instaHelpExcluded: number;
    error?: string;
  }>;
}

export async function runMultiMarketCollection(
  config: MultiMarketConfig
): Promise<MultiMarketPreviewPlan> {
  const markets = config.markets.filter((m) =>
    SUPPORTED_STOREFRONT_MARKETS.includes(m)
  );
  const includeAppStore = config.includeAppStore ?? true;
  const includeGooglePlay = config.includeGooglePlay ?? true;
  const appStoreMaxPages = Math.min(Math.max(config.appStoreMaxPages ?? 2, 1), 10);
  const googlePlayNum = Math.min(Math.max(config.googlePlayNum ?? 100, 10), 2500);

  const plannedAdapters: MultiMarketPreviewPlan["plannedAdapters"] = [];
  for (const market of markets) {
    if (includeAppStore) {
      plannedAdapters.push({
        market,
        platform: "APP_STORE",
        maxItems: appStoreMaxPages * 50,
      });
    }
    if (includeGooglePlay) {
      plannedAdapters.push({
        market,
        platform: "GOOGLE_PLAY",
        maxItems: googlePlayNum,
      });
    }
  }

  if (config.previewOnly !== false) {
    return {
      mode: "PREVIEW_ONLY",
      markets,
      plannedAdapters,
    };
  }

  const results: NonNullable<MultiMarketPreviewPlan["results"]> = [];
  for (const market of markets) {
    if (includeAppStore) {
      const appRes = await collectAppleAppStoreReviews({
        country: market,
        maxPages: appStoreMaxPages,
        sortBy: "mostRecent",
      });
      results.push({
        market,
        platform: "APP_STORE",
        rawFetched: appRes.rawFetched,
        insertedRecords: appRes.insertedRecords,
        duplicateOccurrencesLinked: appRes.duplicateOccurrencesLinked,
        instaHelpExcluded: appRes.instaHelpExcluded,
      });
    }
    if (includeGooglePlay) {
      const gpRes = await collectGooglePlayReviews({
        country: market,
        lang: "en",
        num: googlePlayNum,
        sort: "NEWEST",
      });
      results.push({
        market,
        platform: "GOOGLE_PLAY",
        rawFetched: gpRes.rawFetched,
        insertedRecords: gpRes.insertedRecords,
        duplicateOccurrencesLinked: gpRes.duplicateOccurrencesLinked,
        instaHelpExcluded: gpRes.instaHelpExcluded,
        ...(gpRes.error ? { error: gpRes.error } : {}),
      });
    }
  }

  return {
    mode: "EXECUTED",
    markets,
    plannedAdapters,
    results,
  };
}
