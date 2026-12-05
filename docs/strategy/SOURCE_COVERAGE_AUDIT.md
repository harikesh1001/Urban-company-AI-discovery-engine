# Phase 0 — Source Coverage & Collector Audit

**Date:** 2026-12-05  
**Scope:** All 4 persisted `Source` rows + collector modules under `src/services/collectors/`.

---

## 1. Existing Source Inventory (`VERIFIED`)

| Source Key | Name | Access Method | Occurrences | Runs | Attempted / Accepted / Dups | Published Date Range | Last Successful Run | Status |
| :--- | :--- | :--- | ---: | ---: | :---: | :---: | :---: | :--- |
| `GOOGLE_PLAY` | Google Play Store Reviews | `PUBLIC_HTML_FEED` (`google-play-scraper`) | **6,491** | 10 | 10,213 / 1,924 / 6,789 | `2016-01-17` to `2026-12-01` | `2026-12-02` (`SUCCESS`) | Working (script/batch) |
| `APP_STORE` | Apple App Store Reviews | `MANUAL_RESEARCH_LOG` (iTunes RSS JSON) | **2,179** | 57 | 2,285 / 2,175 / 110 | `2016-03-22` to `2026-12-01` | `2026-12-02` (`SUCCESS`) | Working (script/batch) |
| `REDDIT` | Reddit Public Discussions | `MANUAL_RESEARCH_LOG` | **4** | 4 | 4 / 4 / 0 | `2022-10-27` to `2026-05-23` | `2026-12-02` (`SUCCESS`) | Manual only (no collector) |
| `SYNTHETIC_HARNESS` | Synthetic Test Harness | `INTERNAL_TEST` | **0** | 7 | 11 / 4 / 7 | `N/A` | `2026-12-02` (`SUCCESS`) | Internal test only |

*(YouTube adapter `src/services/collectors/youtubeCollector.ts` exists as a stub returning `SKIPPED_MISSING_API_KEY` when `YOUTUBE_API_KEY` is unset and `rawFetched: 0` otherwise — no `YOUTUBE` `Source` row exists in PostgreSQL.)* (`VERIFIED`)

---

## 2. Collector Capability & Limitations (`VERIFIED`)

1. **Apple App Store (`appStoreCollector.ts`):**
   - Uses public iTunes RSS JSON feed (`appId = "1032480595"`, `country = "in"`, `maxPages <= 10`, 50 reviews/page max = 500 per sort/country). (`VERIFIED`)
   - Excludes InstaHelp-only items (`isInstaHelpText`). (`VERIFIED`)
   - **Limitations:** Hard RSS cap of 10 pages per storefront/sort; no country/city metadata captured in `platformMetadataJson` (`NOT AVAILABLE`). (`VERIFIED`)
2. **Google Play (`googlePlayCollector.ts`):**
   - Uses `google-play-scraper` (`appId = "com.urbanclap.urbanclap"`, `lang = "en"`, `country = "in"`, `num <= 2500`). (`VERIFIED`)
   - **Limitations:** Unofficial scraper subject to Google Play pagination/rate-limit throttling; `platformMetadataJson` has `0` country/city keys (`NOT AVAILABLE`). (`VERIFIED`)
3. **YouTube (`youtubeCollector.ts`):**
   - Stub only; requires `YOUTUBE_API_KEY` and actual YouTube Data API v3 `commentThreads.list` implementation. (`VERIFIED`)
4. **Reddit / Forums / Other Sources:**
   - No automated Reddit JSON/API collector or Trustpilot/MouthShut/Consumer Forum adapter exists. (`VERIFIED`)
   - **Terms-of-Service & Access Constraints (`ASSUMPTION`):** Public RSS/JSON endpoints (Reddit public `.json` with User-Agent or official OAuth API, YouTube Data API v3, Play/App Store) must respect rate limits and avoid scraping behind login/CAPTCHA walls.

---

## 3. Missing Collection Opportunities (`INFERRED`)

- **Geography & Language Expansion:** Collect country-specific App Store/Play Store storefronts (`ae`, `sg`, `sa`, `in` with `hi`/regional languages) and persist `country` + `lang` into `SourceOccurrence.platformMetadataJson` so geography coverage is measurable. (`INFERRED`)
- **Reddit & Public Forum Collectors:** Add a rate-limited Reddit public search collector (`r/india`, `r/bangalore`, `r/delhi`, `r/mumbai`, `r/indiasocial`) for longitudinal post-service stories that app store reviews rarely capture. (`INFERRED`)
- **YouTube Comment Collector:** Complete `youtubeCollector.ts` using YouTube Data API v3 for Urban Company service review/complaint videos. (`INFERRED`)
- **UI Triggering:** Expose controlled collection runs or status in `Evidence Collection` (guarded by admin auth / `READ_ONLY_PUBLIC_MODE`). (`INFERRED`)
