# Phase 0 — Data Reconciliation Audit

**Date:** 2026-12-05  
**Database:** Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`) queried read-only via `DIRECT_URL`.  
**Rule:** Pipeline stages are never added together when they represent overlapping or multi-stage views of the same items.

---

## 1. Reconciled Database & Pipeline Inventory (`VERIFIED`)

| # | Pipeline Stage / Entity | Verified Count | Exact Source / Calculation | Status |
| :--- | :--- | ---: | :--- | :--- |
| 1 | **Raw Collected Attempts** | **12,502** | `SUM(recordsAttempted)` across 71 empirical `SourceCollectionRun`s (excluding 7 `SYNTHETIC_HARNESS` runs with 11 attempts). | `VERIFIED` |
| 2 | **Records Accepted in Runs** | **4,103** | `SUM(recordsAccepted)` across 71 empirical `SourceCollectionRun`s (`+1,002` earlier Phase 4/5 direct-ingested records = 5,105). | `VERIFIED` |
| 3 | **Run-Logged Analytical Duplicates** | **6,899** | `SUM(analyticalDuplicateCount)` across 71 empirical `SourceCollectionRun`s (`110` App Store + `6,789` Google Play). | `VERIFIED` |
| 4 | **Source Occurrences** | **8,674** | `COUNT(*)` on `SourceOccurrence` (`6,491` Google Play + `2,179` Apple App Store + `4` Reddit). | `VERIFIED` |
| 5 | **Unique Source Records** | **5,105** | `COUNT(*)` on `SourceRecord` where `provenanceTier != 'SYNTHETIC_TEST_FIXTURE'` (`0` synthetic rows in `SourceRecord`). | `VERIFIED` |
| 6 | **Persisted Multi-Occurrence Duplicate Links** | **3,569** | `SourceOccurrence (8,674) - SourceRecord (5,105)` — multiple occurrences pointing to the same canonical `SourceRecord`. | `VERIFIED` |
| 7 | **Excluded / Out-of-Scope Records** | **533** | `COUNT(*)` on `SourceRecord` where `isExcludedFromAnalysis = true` (`0` tombstoned). | `VERIFIED` |
| 8 | **Eligible Active Records** | **4,572** | `SourceRecord (5,105) - Excluded (533) - Tombstoned (0)`. | `VERIFIED` |
| 9 | **AI-Classified Records** | **153** | `COUNT(*)` on `AIClassification` (153 unique `SourceRecord`s; 3.35% of 4,572 eligible active records). | `VERIFIED` |
| 10 | **Experience Signals (Multi-Label)** | **263** | Sum of `aspectTagsJson.length` across 153 `AIClassification` rows (`65` records contain 2+ signals). | `VERIFIED` |
| 11 | **Evidence Spans** | **383** | `COUNT(*)` on `EvidenceSpan` (character-offset-anchored quotes). | `VERIFIED` |
| 12 | **Human-Reviewed Records** | **0** | `COUNT(*)` on `HumanReview`. | `VERIFIED` |
| 13 | **Validated Themes / Persisted Insights / Opportunities** | **0 / 0 / 0** | `COUNT(*)` on `ResearchTheme`, `ResearchInsight`, `ProductOpportunity`. | `VERIFIED` |

*(Companion MVP tables also verified: `HouseholdProfile: 20`, `ServiceMemoryRecord: 43`, `CareChecklistItem: 88`, `CompanionInteraction: 3`, `NextNeedPlan: 15`, `ProductAnalyticsEvent: 88`.)*

---

## 2. Investigation of the Historical "~15,000 Collected Records" Claim

- **Verdict:** **NOT SUPPORTED / UNRECONCILED** (`VERIFIED`).
- **Database Check:** Total `recordsAttempted` across all 71 empirical `SourceCollectionRun`s is **12,502** (and **12,513** if including 11 `SYNTHETIC_HARNESS` attempts). Persisted `SourceOccurrence`s total **8,674**, and unique `SourceRecord`s total **5,105**. (`VERIFIED`)
- **CSV / Export Check:** Largest CSV exports under `docs/research/phase-6/exports/` are:
  - `raw_collection.csv`: **6,512** lines
  - `normalized_unique_records.csv`: **6,209** lines
  - `uc_specific_records.csv`: **6,209** lines
  - `relevance_screened_records.csv`: **5,599** lines
  - Phase 8 `CURATED_EVIDENCE_SET.csv`: **819** lines
  None of the tracked CSV files contain 15,000 rows, and `rg "15,000|15000" docs/` returned 0 matches. (`VERIFIED`)
- **Likely Cause of Historical Confusion (`INFERRED`):** Summing overlapping numbers (e.g., `8,674` occurrences + `6,899` run-logged duplicate hits = `15,573`, or summing `recordsAttempted` + `SourceOccurrence`s) produces ~15,000, which is a classic double-counting error. We explicitly reject adding overlapping stages and retain **12,502** raw attempted / **8,674** occurrences / **5,105** unique records.

---

## 3. Discrepancy Between Run Logs and Persisted Counts

- `SourceCollectionRun` logged **6,899** `analyticalDuplicateCount` hits (`6,789` Google Play + `110` App Store), whereas `SourceOccurrence (8,674) - SourceRecord (5,105)` equals **3,569** persisted duplicate links. (`VERIFIED`)
- **Explanation (`INFERRED`):** Later collection runs skipped re-inserting already-known `externalRecordId`s or duplicate `contentHash` rows after incrementing `analyticalDuplicateCount`, rather than creating a new `SourceOccurrence` row for every duplicate hit.
