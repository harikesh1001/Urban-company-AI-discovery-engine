# Phase 2B — Denominator Reconciliation & Exit Criteria

**Verification Date:** 2026-12-06  
**Branch:** `checkpoint/claude-handoff-20261202`

---

## 1. EvidenceSpan & Source Occurrence Reconciliation

### A. Historical `EvidenceSpan` Progression (`8,201` Total Empirical Spans)
- **Phase 1 / 2A Baseline (`303` classified):** `776` spans
- **Phase 2B Benchmark 1 (`+100` @ 20 RPM seq -> `403`):** `+262` -> `1,038` spans
- **Phase 2B Benchmark 2 (`+100` @ 60 RPM conc=3 -> `503`):** `+166` -> `1,204` spans
- **Phase 2B Benchmark 3 (`+97` @ 20 RPM conc=2 -> `600`):** `+233` -> `1,437` spans
- **Phase 2B Stage 1 Partial (`+129` -> `729`):** `+185` -> `1,622` spans (`1,533` `AI_CANDIDATE` + `89` `DETERMINISTIC_FALLBACK`)
- **Zero-Cost Offline Completion (`+3,843` -> `4,572`):** `+6,579` -> **`8,201` total empirical `EvidenceSpan`s** (`100.00%` exact offset match).

### B. Source-by-Source Occurrence Reconciliation
- `GOOGLE_PLAY`: `4,537` occurrences
- `APP_STORE`: `2,121` occurrences
- `REDDIT`: `4` occurrences
- **Total Eligible `SourceOccurrence`s:** `6,662` linking into **`4,572` unique eligible `SourceRecord`s** (`2,090` deduplicated cross-run links; never counted as `6,662` unique customers).
- **Synthetic Scenarios (`SYNTHETIC_SCENARIO`):** `12` separate non-empirical scenarios, excluded from all `SourceRecord` counts.

---

## 2. Phase 2B Exit Criteria Checklist

| Criterion | Status | Evidence |
| --- | :---: | --- |
| All `4,572` eligible `SourceRecord`s classified (`0` unclassified) | **PASS** | `640` Gemini + `89` Fallback + `3,843` Offline = `4,572` |
| `0` duplicate `AIClassification` rows | **PASS** | SQL `GROUP BY "sourceRecordId" HAVING COUNT(*) > 1` = `0` |
| `100%` `EvidenceSpan` character-offset grounding | **PASS** | `8,201 / 8,201` exact matches across all 3 provenances |
| Provenance & synthetic separation in UI & APIs | **PASS** | `OverviewSection`, `ClassificationReviewSection`, `ThemesInsightsSection` |
| Stratified 150-record human validation sample & review UI | **PASS** | `GET /api/evaluation/sample` (`50` / `25` / `75`) + Review Queue |
| No fabricated human accuracy / ground-truth labels | **PASS** | `HumanReview = 0`, accuracy explicitly reported `UNVERIFIED` |
| TypeScript, Vitest, ESLint, and Next.js build passing | **PASS** | Verified in final gate run |
| **Human Validation Gate (Before Phase 3 Product Claims)** | **PENDING** | Requires manual adjudication of the 150-record sample |
