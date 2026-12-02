# Parallel Track A — Public Urban Company Evidence Collection Log

**Initiated:** December 1, 2026  
**Strict Rule:** Zero fabricated reviews, zero synthetic records mixed into empirical counts, and mandatory preservation of exact platform `sourceUrl`, `externalRecordId`, `publishedAt`, and `collectedAt` per `SourceOccurrence`.

---

## Verified Source Endpoints Identified (Dec 1, 2026)

| Source Key | Platform / Listing Verified via `search_web` | Public Endpoint / Listing URL | Collection Method & Expected Limitation | Status |
| :--- | :--- | :--- | :--- | :--- |
| `APP_STORE` | Urban Company: Home Services (Apple App Store India — ID `1032488382`) | `https://apps.apple.com/in/app/urban-company-home-services/id1032488382` (Public iTunes RSS JSON feed: `https://itunes.apple.com/in/rss/customerreviews/id=1032488382/sortBy=mostRecent/json`) | Official public iTunes RSS feed (`ITUNES_RSS`) returning genuine review IDs, timestamps, star ratings, titles, and texts. Note: Sandbox blocks live curl; requires non-sandboxed collector run or user-authorized network fetch in Phase 3B-2. | Source Identified — Ready for Capture |
| `GOOGLE_PLAY` | Urban Company: Home Services (Google Play Store) | `https://play.google.com/store/apps/details?id=com.urbanclap.urbanclap` | Inspect official Play Store package ID & public review pages / researcher CSV capture; expect pagination/anti-bot limits. Store exact review permalink where exposed (`UNVERIFIED_PUBLIC_CANDIDATE` until researcher verified). | Source Identified — Needs Inspection Capture |
| `REDDIT` | Public discussions in `r/india`, `r/bangalore`, `r/delhi` | Verified threads pending direct raw permalink & date extraction | Note: Reddit frequently triggers bot/login walls on automated requests (`FAILED_BOT_CHALLENGE`). Capture strictly via manual public permalink inspection without bypassing anti-bot gates. | Candidate Channel — Manual Inspection Required |

---

## Collection Progress Counter (Honest Current State: `2026-12-01`)

- **`VERIFIED_PUBLIC` (Urban Company-Specific):** `0` (Ingestion begins once Stage 3B-1/3B-2 schema + sanitizer exist and live public capture runs).
- **`UNVERIFIED_PUBLIC_CANDIDATE`:** `0`.
- **`DISCOVERY_INTERVIEW` (`GENUINE_INTERVIEW_NOTE`):** `0` recorded (`5–6` recruitment initiated today, Dec 1).
- **`MVP_USABILITY_TEST` (`GENUINE_INTERVIEW_NOTE`):** `0` recorded (`3+` scheduled after Dec 8).
- **`SYNTHETIC_TEST_FIXTURE`:** Segregated (`SYN-01`..`SYN-20` in docs only; excluded from empirical counts).
