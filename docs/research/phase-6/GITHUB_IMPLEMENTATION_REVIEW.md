# GitHub Implementation & Reference Project Review — Phase 6

## 1. Reference Projects Inspected
- **Keep SIP Active** (`7,600 -> 2,586 -> 443 -> 344 -> 219` first-person accounts), **Rhythm SIP** (`13,609 -> 2,237 -> 1,856 -> 1,322`), and **SIP Care** (`2,569 -> 1,411 -> 27`).
- **Key Takeaways Adopted:** Multi-stage deterministic screening before LLM calls; explicit denominator-backed funnels; preserving raw/irrelevant records in the raw layer; blind human evaluation; separating UC-specific from contextual evidence.

## 2. Public GitHub Repositories Inspected
1. **`himanshitechfest-iitb/Pain2Product`** (README inspected): End-to-end voice-of-customer pipeline (`21,865` reviews -> 1 shippable feature). Adopted staged filtering and problem-to-feature traceability; rejected blind unverified auto-synthesis.
2. **`lisbuenas/google-play-reviews-scraper`** (README inspected): Uses `google-play-scraper` for Play Store review extraction (rating, date, thumbsUp, version). Adopted `google-play-scraper` (`NEWEST`, `HELPFULNESS`, `RATING` sorts) into `googlePlayCollector.ts`.
3. **`Jayharwani/friction`** (README inspected): Recurring mobile app complaints index built from public store reviews. Adopted structured complaint categorization and trend separation; rejected conflating app UI complaints with service execution.
4. **`josh99smith/app-reviews-scraper`** (README inspected): Multi-storefront App Store + Google Play review extraction pattern. Adopted multi-storefront (`in`, `ae`, `sg`, `sa`) pagination; rejected Apify paid actor dependency.
5. **`AriBhuiya/ReviewScope`** (`main/README.md` returned 404): Noted unavailable on `main` branch; did not fabricate or copy code.
