# Phase 3 — Cross-Module Data Reconciliation & Metric Definitions

**Audit Date:** 2026-12-07  
**Canonical Source of Truth:** PostgreSQL (Supabase) queried via `src/services/analytics.ts`, `src/services/discoverySynthesis.ts`, and `src/services/journey.ts`.

---

## 1. Canonical Metric Definitions

| Metric Name | DB Source & Filter | API Endpoint | Formula / Unit | Displayed Value |
|---|---|---|---|---:|
| **Unique SourceRecords** | `SourceRecord` where `provenanceTier != "SYNTHETIC_TEST_FIXTURE"` | `/api/analytics` | Count of distinct canonical records | **5,105** |
| **Excluded Records** | `SourceRecord` where `isExcludedFromAnalysis = true` | `/api/analytics` | Includes `251` InstaHelp + short/incomplete records | **533** |
| **Eligible Empirical Records** | `SourceRecord` where `provenanceTier != "SYNTHETIC_TEST_FIXTURE"`, `isExcludedFromAnalysis = false`, `isTombstoned = false` | `/api/analytics`, `/api/themes/suggest`, `/api/journey` | `5,105 - 533` unique records | **4,572** |
| **Source Occurrences** | `SourceOccurrence` joined to non-synthetic `SourceRecord` | `/api/analytics` | Platform observations (`6,491` Google Play + `2,179` App Store + `4` Reddit) | **8,674** |
| **Automated Classification** | `AIClassification` joined to non-synthetic `SourceRecord` | `/api/analytics` | `640` Gemini + `89` Deterministic Fallback + `3,843` Offline Heuristic | **4,572** |
| **Classification Coverage** | `classifiedCount / eligibleActiveRecords × 100` | `/api/analytics` | `4,572 / 4,572 × 100` | **100%** |
| **Evidence Spans** | `EvidenceSpan` joined to non-synthetic `SourceRecord` | `/api/analytics` | Verbatim character-offset spans | **8,489** |
| **AI Adjudication Sample** | `AIReview` (`antigravity-ai-adjudicator-v1.0.0`) | `AI_ADJUDICATION_REPORT.md` | Separate evaluation sample (`75` Accept, `73` Correct, `2` Reject, `0` Insufficient) | **150** |
| **Synthetic Scenarios** | `SYNTHETIC_SCENARIO_LIBRARY` (`SYNTHETIC_TEST_FIXTURE`) | `/api/themes/suggest` | Isolated test scenarios; excluded from empirical totals | **12** |
| **HumanReview / GoldenSetRecord** | `HumanReview`, `GoldenSetRecord` | `/api/analytics`, `/api/evaluation` | Unperformed; disclosed in limitations (not shown as `0` KPI cards) | **0** |

---

## 2. Zero-Value Suppression Rules Applied

1. **Positive verified values**: Displayed normally (`4,572`, `8,489`, `100%`, `150`, `52/55`).
2. **Meaningful negative findings / limitations**: Disclosed in contextual limitation notes (`0 HumanReview rows`, `0 GoldenSetRecord rows`, `0 Insufficient Evidence` in adjudication prose, `4,256` records with no explicit repeat/non-return mention).
3. **Zero values without analytical meaning**: Suppressed (`Metadata Completeness: 0/8674`, `Geography Coverage: 0`, `SYNTHETIC_HARNESS: 0 occurrences`, `Human Approved/Corrected/Rejected: 0`, `Golden Set Size: 0`, `Evaluation Runs: 0`, `0` sidebar badges, `Insufficient: 0` KPI card, `0 failed runs` phrasing).
