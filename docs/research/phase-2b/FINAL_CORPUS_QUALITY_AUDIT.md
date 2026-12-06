# Phase 2B — Final Corpus Quality Audit

**Audit Date:** 2026-12-06  
**Branch / Baseline Commit:** `checkpoint/claude-handoff-20261202` (`42114f6`)  
**Database Target:** Supabase (`ainhpxoqbpjwtbizscek`)  
**Human-Reviewed Ground Truth Status:** `HumanReview = 0`, `GoldenSetRecord = 0`, `EvaluationRun = 0` (**Actual classification accuracy remains UNVERIFIED**).

---

## 1. Verified Corpus & Provenance Baseline

| Metric | Verified Count | Share of `4,572` |
| --- | ---: | ---: |
| **Eligible Empirical `SourceRecord`s** | **4,572** | 100.00% |
| **Gemini AI (`AI_CANDIDATE`)** | **640** | 14.00% |
| **Prior Deterministic Fallback (`DETERMINISTIC_FALLBACK`)** | **89** | 1.95% |
| **Zero-Cost Offline Heuristic (`OFFLINE_HEURISTIC`)** | **3,843** | 84.05% |
| **Unclassified Eligible Records** | **0** | 0.00% |
| **Duplicate `AIClassification` Rows** | **0** | 0.00% |
| **Separate Synthetic Scenarios (`SYNTHETIC_SCENARIO`)** | **12** | Excluded |

---

## 2. Automated Integrity & Abstention Metrics by Provenance

| Provenance | Records | Abstained (`INSUFFICIENT_EVIDENCE` / `UNKNOWN`) | Abstention Rate | `EvidenceSpan`s | Exact Offset Match (`slice === exactText`) | Grounding Rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `AI_CANDIDATE` | 640 | 3 | 0.47% | 1,533 | 1,533 / 1,533 | **100.00%** |
| `DETERMINISTIC_FALLBACK` | 89 | 0 | 0.00% | 89 | 89 / 89 | **100.00%** |
| `OFFLINE_HEURISTIC` (`v2.1.0`) | 3,843 | 912 | 23.73% | 6,642 | 6,642 / 6,642 | **100.00%** |
| **Total Empirical** | **4,572** | **915** | **20.01%** | **8,264** | **8,264 / 8,264** | **100.00%** |

---

## 3. Audit of `src/services/offlineClassifier.ts` (`offline-heuristic-v2.1.0`)

### A. Rule Structure & Multi-Label Behavior
- **Clause Splitting:** Splits `sanitizedContent` on sentence boundaries and contrastive conjunctions (`, but`, `, however`, `, although`, `, yet`, `; however`) when both clauses are verbatim substrings (`>= 6` chars), evaluating each clause independently against `SERVICE_RULES`, `STAGE_RULES`, and `FRICTION_RULES` + negation-aware `POSITIVE_PATTERN`.
- **Negation-Aware Sentiment (`v2.1.0` Fix):**
  - `NEGATED_POSITIVE_PATTERN` catches negated positive phrases (`not good`, `not happy`, `not satisfied`, `not professional`, `good for nothing`) and maps them to `SERVICE_QUALITY` or `PROFESSIONAL_CONDUCT` (`NEGATIVE`) instead of `NONE_OR_PRAISE`.
  - `NEGATED_NEGATIVE_PATTERN` prevents assuming every sentence containing `"not"` is negative (e.g., `"not bad"`, `"no complaints"`, `"not a single issue"`, `"no delay"`).
  - Re-running `3,843` offline records in-place (`v2.0.0 -> v2.1.0`) reduced `NONE_OR_PRAISE` from `1,674` (`43.56%`) to `1,570` (`40.85%`, **-104** false positives) and increased `NEGATIVE` from `1,529` to `1,628` (**+99**).
- **Coexisting Positive & Negative Evidence:** When negative and positive clauses appear in the same record, both `NEGATIVE` and `POSITIVE` `aspectTags` are emitted, positive spans are tagged `COUNTEREVIDENCE_CONTEXT` (or `PRAISE`), and `uncertaintyFlag` is set to `CONTRADICTORY_EVIDENCE` (`629 / 3,843` = `16.37%` mixed records, down from `714`).
- **Abstention & No Demographic Inference:** Inputs `< 12` chars or with zero matched friction/praise keywords emit `INSUFFICIENT_EVIDENCE`, `epistemicClaimBasis: "UNKNOWN"`, and `aspectSentiment: "NOT_EXPRESSED"` (`912 / 3,843` = `23.73%`). No demographic attributes are inferred.

### B. Remaining Limitations Requiring Human Review
1. **High `OTHER_UNCATEGORIZED` Rate (`24.41%` vs. `4.84%` in Gemini):**
   - `OFFLINE_HEURISTIC` assigns `OTHER_UNCATEGORIZED` to `938 / 3,843` records (`24.41%`), compared to `31 / 640` (`4.84%`) in `AI_CANDIDATE`. This reflects conservative keyword abstention on colloquial, Hinglish, or implicit complaints rather than overreach.
2. **Under-Capture of `PRICING_SURCHARGES`:**
   - `OFFLINE_HEURISTIC` captures fewer pricing complaints than `AI_CANDIDATE`, because colloquial pricing phrases fall outside `FRICTION_RULES`.
