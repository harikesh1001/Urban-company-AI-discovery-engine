# Source Adapter Register — Phase 6

| Adapter | File | Status | Live Measured Output |
| :--- | :--- | :--- | :--- |
| **Google Play Store** | `src/services/collectors/googlePlayCollector.ts` | **LIVE & VERIFIED** | `3,000` raw fetched (`NEWEST` 1,500 + `HELPFULNESS` 1,000 + `RATING` 500) -> `2,502` persisted `SourceOccurrence`s across 5 runs. |
| **Apple App Store RSS** | `src/services/collectors/appStoreCollector.ts` | **LIVE & VERIFIED** | Multi-storefront (`in`, `ae`, `sg`, `sa`) -> `1,705` persisted `SourceOccurrence`s across 47 runs. |
| **Manual / Browser-Verified Reddit** | `src/services/ingestion.ts` | **LIVE & VERIFIED** | `4` browser-inspected verbatim excerpts (`REDDIT`, `r/india`, `r/delhi`, `r/bangalore`). |
| **YouTube Data API v3** | `src/services/collectors/youtubeCollector.ts` | **SKIPPED (`YOUTUBE_API_KEY` missing)** | `0` fabricated comments. |
| **Reddit JSON / Trustpilot / MouthShut** | Blocked (`HTTP 403` / anti-bot) | **NOT BYPASSED** | Kept on manual browser-verified queue. |
