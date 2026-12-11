# 02 — Research Methodology and Data Collection

**Canonical Sources:** `docs/strategy/DATA_RECONCILIATION.md`, `docs/strategy/SOURCE_COVERAGE_AUDIT.md`, `docs/final-audit/DATA_RECONCILIATION.md`, `docs/research/phase-4/SOURCE_DISCOVERY_REGISTER.md`

---

## A. Research Objectives

- **Core Question:** Why do eligible core-category Urban Company customers return within 90 days or fail to return after an anchor service?
- **Why Repeat Booking Matters:** Improving 90-day repeat booking drives sustainable retention without customer-acquisition cost or margin-eroding discounts.
- **Why Public Feedback Was Used:** In the absence of internal Urban Company cohort telemetry and completed primary interviews, public reviews and discussions provide observable post-service friction, praise, warranty disputes, and workaround signals.

---

## B. Source Categories (Empirical Customer Voices vs. Company Disclosures)

| Source Category | Type | Persisted Volume (`SourceOccurrence`) | Collection Method & Notes |
|---|---|---:|---|
| **Google Play Reviews** (`com.urbanclap.urbanclap`) | Empirical customer feedback | **6,491** (`10` runs) | `google-play-scraper` (`lang="en"`, `country="in"`, `2016-01-17` to `2026-12-01`); no country/city metadata keys captured |
| **Apple App Store Reviews** (`appId=1032480595`) | Empirical customer feedback | **2,179** (`57` runs) | Public iTunes RSS JSON (`country="in"`, max `10` pages/sort, `2016-03-22` to `2026-12-01`) |
| **Reddit Household Discussions** | Empirical customer feedback | **4** (`4` runs) | Manual exploratory logging (`MANUAL_RESEARCH_LOG`, `2022-10-27` to `2026-05-23`); no bulk automated Reddit collector |
| **Consumer Complaint / Review Sites** (Trustpilot, MouthShut) | Empirical (blocked/queued) | **0** persisted | `UC-PUB-007` Trustpilot gated by anti-bot; manual queue items not bulk-ingested |
| **YouTube Conversations** | Stubbed connector | **0** persisted | `youtubeCollector.ts` returns `SKIPPED_MISSING_API_KEY`; no `YOUTUBE` `Source` row |
| **Urban Company Shareholder Letters & Earnings Transcripts** | Company disclosures (non-empirical) | **0** in empirical `SourceRecord` | Referenced for business context only; strictly separated from customer evidence totals |
| **Synthetic Test Harness** | Internal test fixtures | **0** empirical (`12` isolated scenarios) | `provenanceTier = "SYNTHETIC_TEST_FIXTURE"`, excluded from all empirical counts |

---

## C. Source Eligibility, Deduplication & Data Cleaning

- **Source Occurrence vs. Unique Source Record:** A `SourceOccurrence` is a platform observation (`8,674` rows); a `SourceRecord` is a canonical, deduplicated customer text (`5,105` rows) linked via salted SHA-256 `contentHash` (`3,569` multi-occurrence duplicate links).
- **Inclusion Criteria:** Public Urban Company or broader home-service customer experience text (`provenanceTier != "SYNTHETIC_TEST_FIXTURE"`), non-tombstoned, non-excluded.
- **Exclusion Criteria (`533` excluded):**
  - `251` InstaHelp-only records (`isInstaHelpText` filter — excluded per North Star cohort rules).
  - Short/incomplete or out-of-scope records (`isExcludedFromAnalysis = true`, `0` tombstoned).
- **Data Cleaning:** PII scrubbing (`[NAME_REDACTED]`, `[PARTNER_NAME_REDACTED]`) applied prior to `sanitizedContent` storage; character offsets for `EvidenceSpan` anchor directly to `sanitizedContent`.

---

## D. Reconciled Research Funnel

```mermaid
flowchart LR
  A["1. Raw Collected Attempts<br/>12,502 run-logged attempts<br/>(71 empirical runs)"] --> B["2. Persisted Occurrences<br/>8,674 SourceOccurrences<br/>(6,491 Play + 2,179 App + 4 Reddit)"]
  B --> C["3. Unique Canonical Records<br/>5,105 SourceRecords<br/>(3,569 duplicate links)"]
  C --> D["4. Eligible Empirical Corpus<br/>4,572 SourceRecords<br/>(533 excluded incl. 251 InstaHelp)"]
  D --> E["5. Automated Classification<br/>4,572 Classified (100%)<br/>(640 Gemini + 89 Fallback + 3,843 Offline)"]
  E --> F["6. Verbatim Evidence<br/>8,489 EvidenceSpans<br/>(+ 150 AI Adjudication Sample)"]
```
*Title: Reconciled Research Funnel | Units: Attempts / Occurrences / Unique Records / Spans | Source: PostgreSQL via `src/services/analytics.ts` & `docs/strategy/DATA_RECONCILIATION.md` | Limitation: Excludes `12` synthetic scenarios and `0` persisted `HumanReview` rows.*

| Funnel Stage | Count | Unit | Inclusion / Transformation Rule | Source Artifact | Currency |
|---|---:|---|---|---|---|
| **Historical `~15,000` claim** | **UNRECONCILED** | Mixed (invalid sum) | Rejected: likely summed overlapping `8,674` occurrences + `6,899` run-logged duplicates (`15,573`) | `docs/strategy/DATA_RECONCILIATION.md` | Historical error |
| Raw Collected Attempts | **12,502** | Run attempts | `SUM(recordsAttempted)` across `71` empirical runs (excludes `11` synthetic attempts) | `SourceCollectionRun` | Current |
| Persisted Occurrences | **8,674** | Platform observations | `6,491` Play + `2,179` App Store + `4` Reddit | `SourceOccurrence` | Current |
| Unique Source Records | **5,105** | Canonical records | Deduplicated by `contentHash` (`provenanceTier != SYNTHETIC_TEST_FIXTURE`) | `SourceRecord` | Current |
| Excluded Records | **533** | Canonical records | `isExcludedFromAnalysis = true` (includes `251` InstaHelp) | `SourceRecord` | Current |
| **Eligible Empirical Corpus** | **4,572** | Unique empirical records | `5,105 - 533` (`isTombstoned = false`) | `/api/analytics` | **Authoritative Denominator** |
| Automated Classifications | **4,572** | Classified records (`100%`) | `640` Gemini + `89` Deterministic Fallback + `3,843` Offline Heuristic `v2.2.0` | `AIClassification` | Current |
| Extracted Evidence Spans | **8,489** | Verbatim text spans | Character-offset-anchored quotes in `sanitizedContent` | `EvidenceSpan` | Current |
| AI Adjudication Sample | **150** | Evaluation sample | Stratified `50` Gemini + `25` Fallback + `75` Offline (`AIReview`) | `AI_ADJUDICATION_REPORT.md` | Separate sample |

---

## E. Research Limitations

1. **Public-Feedback Selection Bias:** App-store reviews skew toward extreme positive (`1,775`) and extreme negative (`2,190`) experiences.
2. **Missing Silent Non-Returner Voices:** `4,254` of `4,572` records contain `NO_REPEAT_INFORMATION`; silence cannot be equated to retention or churn.
3. **Incomplete Geographic & Category Metadata:** `platformMetadataJson` has `0` country/city keys, and `2,959` records are `OTHER_OR_UNSPECIFIED` category (generic app-level reviews).
4. **No Direct Retention Cohort Linkage:** Public reviews cannot be joined to Urban Company booking IDs or actual 90-day repeat-booking cohorts.
5. **No Primary Customer Interviews:** Discovery interviews (`5–6` planned) were skipped; segment and product hypotheses remain unvalidated with real customers.
