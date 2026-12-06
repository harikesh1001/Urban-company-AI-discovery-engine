# Phase 2B — Autonomous AI Adjudication Report (`n = 150` Stratified Sample)

**Adjudicator Version:** `antigravity-ai-adjudicator-v1.0.0` (`reviewerProvenance: AI_REVIEWED`)  
**Persistence Model:** `AIReview` in Supabase (`150` rows, `0` `HumanReview` rows fabricated)  
**Metric Classification:** **AI Adjudication Metrics** (NOT human-verified ground truth or precision/recall)

---

## 1. Overall AI Adjudication Metrics (`n = 150`)

| Metric | Count | Rate (%) |
| --- | ---: | ---: |
| **ACCEPT** (Original matches independent AI adjudication) | **75** | **50.00%** |
| **CORRECT** (Refined category, stage, or mixed sentiment needed) | **73** | **48.67%** |
| **REJECT** (Direct polarity inversion) | **2** | **1.33%** |
| **INSUFFICIENT_EVIDENCE** (Abstention required) | **0** | **0.00%** |
| **Overall Original-to-Adjudicator Agreement** | **75 / 150** | **50.00%** |

### Confidence Distribution
- **High (`>= 0.85`):** `54` (`36.00%`)
- **Medium (`0.65 – 0.84`):** `96` (`64.00%`)
- **Low (`< 0.65`):** `0` (`0.00%`)

---

## 2. Results Split by Original Provenance

| Original Provenance | Sample Size | ACCEPT | CORRECT | REJECT | INSUFFICIENT | Agreement Rate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `AI_CANDIDATE` (Gemini) | 50 | 23 | 27 | 0 | 0 | **46.00%** |
| `DETERMINISTIC_FALLBACK` (v1) | 25 | 11 | 12 | 2 | 0 | **44.00%** |
| `OFFLINE_HEURISTIC` (v2.1.0) | 75 | 41 | 34 | 0 | 0 | **54.67%** |

---

## 3. Common Errors & Taxonomy Weaknesses Identified
1. **`MISSED_PRICING_SURCHARGES` (`8` records) & Colloquial Fraud Terms:** Offline rules missed `"looted"`, `"over charge"`, `"extra money"`, `"extra commission"`, `"discount not"`, `"double charge"`, and numeric repair quotes (`"quoted 4500-5000"`).
2. **`GENERIC_ABSTENTION_MISSED_SIGNAL` (`18` records):** Legacy `DETERMINISTIC_FALLBACK` (`v1`) and `OFFLINE_HEURISTIC` (`v2.1.0`) defaulted to `OTHER_UNCATEGORIZED` on phrases like `"no direct contact"`, `"zero customer support"`, `"faulty"`, and `"unreliable"`.
3. **`SENTIMENT_OR_MIXED_MISMATCH` (`11` records):** Contrastive reviews praising technicians while criticizing app glitches or company support were sometimes flattened to a single sentiment.
4. **`POLARITY_INVERSION` (`2` records):** Both occurred in legacy `DETERMINISTIC_FALLBACK` (`v1`); `0` occurred in `OFFLINE_HEURISTIC` (`v2.1.0`) after the negation fix.
5. **Taxonomy Weakness — `NONE_OR_PRAISE` Overloading:** `NONE_OR_PRAISE` combines absence of friction with active customer praise, making it harder to separate neutral completions from genuine advocacy.

---

## 4. Actions Taken in Part 2
- Upgraded `src/services/offlineClassifier.ts` to **`offline-heuristic-v2.2.0`**, adding the exact adjudicated pricing, warranty/support, timing, conduct, app-UX, and service-quality patterns while keeping all `640` `AI_CANDIDATE`, `89` `DETERMINISTIC_FALLBACK`, and `150` `AIReview` records untouched.
