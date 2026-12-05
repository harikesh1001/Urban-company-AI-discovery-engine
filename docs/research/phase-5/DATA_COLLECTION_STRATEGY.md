# Data Collection Strategy — Phase 5

## 1. Strategic Objective & Cohort Guardrails
- **Objective:** Understand what influences whether Urban Company core-category customers complete another booking within 90 days of a completed anchor booking.
- **Cohort Rules:** InstaHelp/quick-service housekeeping cannot initiate the core cohort; exclude redos, warranty claims, and refunded bookings; public reviews alone cannot prove 90-day cohort membership.

## 2. Multi-Source Compliant Collection Tiers
1. **Apple App Store Public RSS (`src/services/collectors/appStoreCollector.ts`):** Unauthenticated public iTunes RSS (`mostRecent` + `mostHelpful`, up to 500/feed) with stable review IDs, ratings, timestamps, and automatic InstaHelp exclusion.
2. **Manual-First Browser-Verified Intake (`/api/records`):** Used for Reddit, Trustpilot, MouthShut, Consumer Forums, and Google Play where automated CLI/API access is gated (`HTTP 403` / anti-bot) — zero CAPTCHA or auth bypass.
3. **YouTube Data API v3 (`src/services/collectors/youtubeCollector.ts`):** Official API adapter; skips cleanly when `YOUTUBE_API_KEY` is absent.
4. **Primary Discovery Interviews (`INTERVIEW_RECRUITMENT_PACK.md`):** 5–6 genuine `>= 90`-day cohort customers logged separately as `GENUINE_INTERVIEW_NOTE`.

## 3. Deduplication & Privacy
- Exact normalized SHA-256 (`contentHash`), raw pre-sanitization integrity hash (`rawContentSha256`), canonical URL normalization, and `SourceOccurrence` cross-post linking.
- Bounded PII redaction (`sanitizePii`) and source-scoped pseudonyms (`createSourceScopedPseudonym`) before storage.
