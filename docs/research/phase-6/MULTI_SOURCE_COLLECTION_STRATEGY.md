# Multi-Source Collection Strategy — Phase 6

1. **Google Play (`com.urbanclap.urbanclap`):** `src/services/collectors/googlePlayCollector.ts` using `google-play-scraper` across `NEWEST`, `HELPFULNESS`, and `RATING` sorts with `skipDuplicates: true` idempotent occurrence writes and automatic InstaHelp exclusion.
2. **Apple App Store (`1032480595`):** `src/services/collectors/appStoreCollector.ts` across multiple storefronts (`in`, `ae`, `sg`, `sa`) and sort modes (`mostRecent`, `mostHelpful`) via public iTunes RSS.
3. **YouTube Data API v3:** `src/services/collectors/youtubeCollector.ts` (skips cleanly when `YOUTUBE_API_KEY` is missing; zero fabricated data).
4. **Reddit / Trustpilot / MouthShut:** Documented `HTTP 403` / anti-bot gates; handled strictly via browser-verified manual intake without bypassing restrictions.
5. **Two-Stage Screening Efficiency:** All raw records pass deterministic Stages A–E (`screenMultiStage`) before selective Stage F (`gemini-3.5-flash-lite`) deep classification.
