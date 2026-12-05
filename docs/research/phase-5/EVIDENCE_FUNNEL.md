# Reconciled Evidence Funnel — Phase 5.1

**Reconciled Date:** 2026-12-02 (Direct read-only PostgreSQL verification)

## Exact Mathematical Reconciliation
- **Historical `SourceCollectionRun`s:** `28` total (`7` cleaned-up `SYNTHETIC_HARNESS` runs + `21` empirical runs).
- **Why `326` run-sum occurrences vs `315` live `SourceOccurrence`s:** `11` occurrences belonged to the `7` cleaned-up `SYNTHETIC_HARNESS` runs (`326 - 11 = 315` live empirical occurrences).
- **Why `315` `SourceOccurrence`s vs `314` unique `SourceRecord`s:** `1` Apple App Store review appeared on both `mostRecent` and `mostHelpful`, linking `2` occurrences to `1` unique `SourceRecord` (`315 - 1 = 314`).
- **Exclusions (`31` total):** `28` InstaHelp-only + `3` completeness-flagged (`314 - 31 = 283` eligible records).
- **Classification Progress (`73 / 283`):** `13` (Phase 4E) + `30` (Batch 1) + `30` (Batch 2) = **`73` classified** (`72` `AI_CANDIDATE` via `gemini-3.5-flash-lite`, `1` `DETERMINISTIC_FALLBACK`, `0` failed), **`210` remaining**.

| Stage | Count | % (Exact Denominator) |
| :--- | ---: | :--- |
| Empirical `SourceOccurrence`s | **315** | 100.0% (315/315) |
| Unique `SourceRecord`s | **314** | 99.7% (314/315 occurrences) |
| Excluded (`28` InstaHelp + `3` completeness) | **31** | 9.9% (31/314 unique) |
| Eligible Active `SourceRecord`s | **283** | 90.1% (283/314 unique) |
| Stage 2 Classified (`72` AI + `1` Fallback) | **73** | 25.8% (73/283 eligible) |
| Eligible Unclassified Remaining | **210** | 74.2% (210/283 eligible) |
| Human-Reviewed Classifications | **0** | 0.0% (0/73 classified) |
| Blind Golden Set Queue (`GOLDEN_SET_40_QUEUE.csv`) | **40** | 0/40 annotated by human |
