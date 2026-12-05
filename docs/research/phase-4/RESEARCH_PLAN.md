# Phase 4 Research Plan — Urban Company Consumer Growth

**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`
**Deadline:** December 13, 2026, 3:59 PM IST
**Business Objective:** Increase the percentage of Urban Company customers who complete another service booking within 90 days of a completed anchor booking.

## 1. Cohort Definition & Guardrails
- **Anchor Cohort:** Count each customer once when their first completed booking in a selected month belongs to a core category (AC/Appliance, Home Cleaning, Salon/Spa, Repair/Maintenance).
- **Exclusions:** Exclude InstaHelp / quick-service housekeeping from cohort initiation. Exclude redos, warranty claims, and refunded bookings from repeat counts.
- **Repeat Definition:** A subsequent completed booking in any category within 90 days of the anchor booking.
- **Non-Negotiable Epistemic Rules:**
  - Public reviews **cannot** establish actual 90-day cohort repeat/churn rates unless explicitly stated.
  - Generic home-services feedback is **contextual only**, never proof of UC customer behavior.
  - Never infer "forgetting" or "lack of recall" as the root cause without explicit evidence.
  - Zero-discount, customer-side digital product constraints only (no coupons, memberships, pricing changes, or partner commission/management changes).

## 2. Research Workstreams
1. **Public-Source Discovery (Track A-1):** Discover ~20 candidate public sources across Reddit, Trustpilot, MouthShut, Google Play, Apple App Store, Quora, and public UC investor/news disclosures. Resolve redirect URLs, inspect full original threads, extract verbatim excerpts, and promote genuinely inspected records from `UNVERIFIED_PUBLIC_CANDIDATE` to `VERIFIED_PUBLIC` in the engine.
2. **Primary Discovery Interviews (Track A-2):** Recruit and interview **5–6 genuine Urban Company customers** whose anchor booking occurred >= 90 days prior, balancing repeaters, non-repeaters, and switchers across multiple categories.
3. **Golden Set & AI Evaluation:** Annotate ~20 genuinely verified records in `GoldenSetRecord`, run `GENUINE_PUBLIC_GOLD_SET` evaluation, and log 2–3 real rejected/corrected AI outputs.
4. **Synthesis & MVP Selection:** Compare at least 3 competing problem hypotheses using evidence strength, UC specificity, severity, 90-day relevance, cross-category potential, addressability, feasibility, and counterevidence before selecting the smallest testable MVP.
5. **Usability Testing (3+ Target Users) & Final Deck (<= 10 Slides):** Test the MVP with >= 3 target-segment users, iterate, and compile the final presentation and AI Evidence Log.
