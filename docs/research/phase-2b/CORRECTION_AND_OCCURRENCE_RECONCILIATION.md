# Phase 2B — Classifier Sentiment Correction & Occurrence Reconciliation Report

**Date:** 2026-12-06  
**Branch:** `checkpoint/claude-handoff-20261202`

---

## 1. Positive Sentiment Negation Fix (`offline-heuristic-v2.1.0`)

### Root Cause Identified
In `offline-heuristic-v2.0.0`, `POSITIVE_PATTERN` matched tokens such as `good`, `happy`, `satisfied`, `professional`, `polite`, and `clean` independently of preceding negation, causing negated statements (e.g., `"not good"`, `"not happy"`, `"not satisfied"`, `"not professional"`) to emit `NONE_OR_PRAISE` / `POSITIVE` when no separate friction keyword was present in the same clause.

### Corrective Changes (`src/services/offlineClassifier.ts`)
1. **Negation-Aware Positive Matching (`NEGATED_POSITIVE_PATTERN`):**
   - Explicitly detects negated positive expressions (`not good`, `not happy`, `not satisfied`, `not professional`, `good for nothing`, `far from good`, etc.) and maps them to `SERVICE_QUALITY` or `PROFESSIONAL_CONDUCT` (`NEGATIVE`) instead of `NONE_OR_PRAISE`.
2. **Negated-Negative Protection (`NEGATED_NEGATIVE_PATTERN`):**
   - Prevents assuming every sentence containing `"not"` or `"no"` is negative: phrases like `"not bad"`, `"no complaints"`, `"not a single issue"`, and `"no delay"` suppress false-positive friction matches on the negated term.
3. **Contrastive Clause Splitting (`splitVerbatimClauses`):**
   - Splits sentences on contrastive conjunctions (`, but`, `, however`, `, although`, `, yet`, `; however`) when both clauses are verbatim substrings (`>= 6` chars), preserving genuine mixed sentiment without altering original customer text.
4. **In-Place Re-Classification (`reclassifyOfflineHeuristicBatch`):**
   - Updated only `OFFLINE_HEURISTIC` rows (`3,843` records) in-place to `offline-heuristic-v2.1.0`, preserving `640` `AI_CANDIDATE` and `89` `DETERMINISTIC_FALLBACK` rows untouched with `0` duplicate `AIClassification` rows.

---

## 2. `SourceOccurrence` Count Reconciliation (`8,674` vs. `6,662`)

### Exact Supabase Reconciliation
The apparent discrepancy between Phase 0 (`8,674` occurrences) and the Phase 2B audit (`6,662` occurrences) is **purely a scope filter difference** (`allNonSynthetic` vs. `eligibleActiveOnly`), **not** missing, deleted, or archived data:

| Source Key | Phase 0 Historical (`allNonSynthetic` across `5,105` `SourceRecord`s) | Phase 2B Audit (`eligibleActiveOnly` across `4,572` `SourceRecord`s) | Difference (`Excluded` from Analysis across `533` `SourceRecord`s) | Explanation | Affects `4,572` Eligible Unique Records? |
| --- | ---: | ---: | ---: | --- | :---: |
| `GOOGLE_PLAY` | **6,491** | **4,537** | **-1,954** | `1,954` occurrences belong to `SourceRecord`s with `isExcludedFromAnalysis = true` (short `< 12` chars / non-eligible / InstaHelp) | **No** |
| `APP_STORE` | **2,179** | **2,121** | **-58** | `58` occurrences belong to `SourceRecord`s with `isExcludedFromAnalysis = true` | **No** |
| `REDDIT` | **4** | **4** | **0** | All 4 Reddit occurrences link to eligible `SourceRecord`s | **No** |
| **Total** | **8,674** | **6,662** | **-2,012** | `8,674 - 2,012 = 6,662` (`isTombstoned = 0`, `SYNTHETIC_TEST_FIXTURE = 0`) | **No (`4,572` unchanged)** |
