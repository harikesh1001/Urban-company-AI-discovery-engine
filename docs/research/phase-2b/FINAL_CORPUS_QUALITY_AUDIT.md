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
| `OFFLINE_HEURISTIC` | 3,843 | 927 | 24.12% | 6,579 | 6,579 / 6,579 | **100.00%** |
| **Total Empirical** | **4,572** | **930** | **20.34%** | **8,201** | **8,201 / 8,201** | **100.00%** |

---

## 3. Audit of `src/services/offlineClassifier.ts` (`offline-heuristic-v2.0.0`)

### A. Rule Structure & Multi-Label Behavior
- **Clause Splitting:** Splits `sanitizedContent` on `/[^.!?\n]+(?:[.!?]+|$)/g`, evaluating each clause independently against `SERVICE_RULES`, `STAGE_RULES`, and `FRICTION_RULES` + `POSITIVE_PATTERN`.
- **Coexisting Positive & Negative Evidence:** When negative and positive clauses appear in the same record, both `NEGATIVE` and `POSITIVE` `aspectTags` are emitted, positive spans are tagged `COUNTEREVIDENCE_CONTEXT` (or `PRAISE`), and `uncertaintyFlag` is set to `CONTRADICTORY_EVIDENCE` (`714 / 3,843` = `18.58%` mixed records).
- **Abstention & No Demographic Inference:** Inputs `< 12` chars or with zero matched friction/praise keywords emit `INSUFFICIENT_EVIDENCE`, `epistemicClaimBasis: "UNKNOWN"`, and `aspectSentiment: "NOT_EXPRESSED"` (`927 / 3,843` = `24.12%`). No demographic attributes are inferred.

### B. Identified Bias, Overuse, and False-Positive Risks
1. **High `OTHER_UNCATEGORIZED` Rate (`24.82%` vs. `4.84%` in Gemini):**
   - `OFFLINE_HEURISTIC` assigns `OTHER_UNCATEGORIZED` to `954 / 3,843` records (`24.82%`), compared to `31 / 640` (`4.84%`) in `AI_CANDIDATE`. This reflects conservative keyword abstention on colloquial, Hinglish, or implicit complaints rather than overreach.
2. **Elevated `NONE_OR_PRAISE` Rate (`43.56%` vs. `30.31%` in Gemini):**
   - `OFFLINE_HEURISTIC` assigns `NONE_OR_PRAISE` to `1,674 / 3,843` records (`43.56%`), vs. `194 / 640` (`30.31%`) in `AI_CANDIDATE`.
   - **Root Cause:** `POSITIVE_PATTERN` matches tokens like `good`, `great`, `clean`, `best` in clauses lacking an explicit `FRICTION_RULES` token even when negated (e.g., `"not good"`, `"good for nothing"`). Human review of the 75-record offline sample is required to quantify this false-positive rate.
3. **Under-Capture of `PRICING_SURCHARGES` (`3.23%` vs. `18.13%` in Gemini):**
   - `OFFLINE_HEURISTIC` captures `124 / 3,843` (`3.23%`) pricing complaints vs. `116 / 640` (`18.13%`) in `AI_CANDIDATE`, because colloquial pricing phrases (e.g. `"charged double"`, `"looted"`, `"money waste"`) fall outside `FRICTION_RULES`.
