# Phase 2A — Classification Quality Audit & Scale-Up Estimate

**Date:** 2026-12-05  
**Scope:** Full audit of `253` pre-batch `AIClassification` rows + `50`-record controlled verification batch (`303` total classified).

---

## 1. Quality Audit of the 253 Existing Classifications (`VERIFIED`)

*(Note: Target sample size was 300; because only 253 existed prior to the Phase 2A controlled batch, all 253 were audited and the 50-record controlled batch raised total classified records to **303**.)*

- **Total Audited (`pre-batch`):** `253` `AIClassification` rows (`430` multi-label aspect signals; `1.70` signals/record).
- **Evidence-Span Grounding Rate:** **100.00%** (`633` character-offset-verified `EvidenceSpan`s; `0` rows had zero spans).
- **AI vs. Deterministic Fallback:** `243` `AI_CANDIDATE` (`96.05%`) vs `10` `DETERMINISTIC_FALLBACK` (`3.95%`).
- **Human Review Status:** `243` `PENDING_REVIEW`, `10` `REQUIRES_HUMAN_REVIEW`, **0** `HumanReview` rows.
- **Confidence Calibration:** Mean `confidenceScore` = **0.978** across `243` `AI_CANDIDATE` rows (`null` on all `10` deterministic fallbacks). Gemini exhibits high confidence clustering (~0.98) even on borderline reviews, reinforcing the requirement for human adjudication & Golden Set benchmarking.
- **Service Category Distribution (`430` signals):** `OTHER_OR_UNSPECIFIED`: `159` (`36.98%`, mainly app/support reviews), `HOME_CLEANING`: `131`, `AC_APPLIANCE`: `89`, `SALON_SPA`: `24`, `REPAIR_MAINTENANCE`: `19`, `MULTI_CATEGORY`: `8`.
- **Journey Stage Distribution:** `FULFILLMENT_DELIVERY`: `220`, `POST_SERVICE`: `119`, `PRE_BOOKING`: `40`, `DISCOVERY`: `32`, `UNSPECIFIED_OR_AMBIGUOUS`: `13`, `REBOOKING_INTENT`: `6`.
- **Friction & Sentiment:** `NEGATIVE`: `325`, `POSITIVE`: `87`, `NEUTRAL`: `10`, `MIXED`: `8`; top frictions: `NONE_OR_PRAISE` (`82`), `WARRANTY_SUPPORT` (`66`), `SERVICE_QUALITY` (`62`), `TIMING_DELAYS` (`59`), `PRICING_SURCHARGES` (`50`), `PROFESSIONAL_CONDUCT` (`50`), `APP_UX` (`42`), `OTHER_UNCATEGORIZED` (`19`).

---

## 2. Controlled 50-Record Verification Batch (`VERIFIED`)

- `processedCount`: **50** (`49` `AI_CANDIDATE`, `1` `DETERMINISTIC_FALLBACK`, `0` failed, `0` skipped)
- `totalSpansExtracted`: **143** new validated `EvidenceSpan`s (`776` total spans across **303** classified records)
- **Coverage:** `253 / 4,572` (**5.53%**) -> `303 / 4,572` (**6.63%**)
- **Observed Token Usage:** `39,027` prompt tokens (~`796` / AI call) + `18,156` output tokens (~`371` / AI call), `avgLatencyMs: 3,683 ms`.
- **Estimated Remaining Full-Corpus Work (`4,269` unclassified eligible records):**
  - Estimated Gemini requests: ~`4,269`
  - Estimated tokens: ~**3.40M** input tokens + ~**1.58M** output tokens
  - Estimated wall time at `20 RPM`: ~**214 minutes** (~3.57 hours) in resumable batches.

---

## 3. Golden Set & Evaluation Status (`VERIFIED`)

- `GoldenSetRecord`: **0** rows | `EvaluationRun`: **0** rows.
- Precision, Recall, Macro-F1, and Confusion Matrix are suppressed (`NOT_AVAILABLE`) until authorized human annotators populate `GoldenSetRecord` (target `200–300` records).
