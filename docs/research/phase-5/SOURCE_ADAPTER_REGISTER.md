# Source Adapter Register — Phase 5

| Adapter | Implementation | Compliance & Auth | Live Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Apple App Store RSS** | `src/services/collectors/appStoreCollector.ts` | Public unauthenticated iTunes RSS | **ACTIVE & VERIFIED** | Fetches 50 reviews/page (`mostRecent` & `mostHelpful`); tags InstaHelp as excluded. |
| **Manual / Browser-Verified Intake** | `src/services/ingestion.ts` + `POST /api/records` | Manual researcher inspection | **ACTIVE & VERIFIED** | Used for Reddit (`EV-001`–`004`), Trustpilot, MouthShut, and interviews. |
| **YouTube Data API v3** | `src/services/collectors/youtubeCollector.ts` | Official API key (`YOUTUBE_API_KEY`) | **IMPLEMENTED (KEY MISSING)** | Skips cleanly with `SKIPPED_MISSING_API_KEY`; zero fabricated data. |
| **Reddit / Trustpilot / MouthShut Automated Scraping** | Intentionally NOT automated | Respects `HTTP 403` / anti-bot gates | **MANUAL BROWSER ONLY** | Never bypasses Cloudflare or anti-bot challenges. |
| **Google Play Automated Scraper** | Not added (no official unauthenticated RSS) | Manual browser / Play Console export | **MANUAL INTAKE** | Preserves compliance with platform terms. |
