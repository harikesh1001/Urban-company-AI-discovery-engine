# Phase 2B — Human Validation Protocol (150-Record Stratified Sample)

**Sampling Service:** `src/services/validationSample.ts` (`GET /api/evaluation/sample`)  
**Review UI:** `ClassificationReviewSection.tsx` → **"Load 150-Record Stratified Validation Sample"**  
**Deterministic Seed:** `uc-phase2b-20261206` (FNV-1a hash + round-robin stratum selection)

---

## 1. Stratified Sample Quotas (`n = 150`)

| Classification Provenance | Sample Quota | Corpus Pool | Sampling Method |
| --- | ---: | ---: | --- |
| `AI_CANDIDATE` (Gemini) | **50** | 640 | Stratified by `(serviceCategory, aspectSentiment, journeyStage, frictionCategory)` |
| `DETERMINISTIC_FALLBACK` (Pre-freeze) | **25** | 89 | Stratified round-robin |
| `OFFLINE_HEURISTIC` (`v2.1.0`) | **75** | 3,843 | Stratified round-robin across `118` distinct strata |
| **Total Sample** | **150** | **4,572** | Reproducible, zero synthetic records |

---

## 2. Reviewer Workflow
1. Open **Human Review Queue** in the Discovery Workspace and click **Load 150-Record Stratified Validation Sample**.
2. Filter by provenance (`ALL`, `AI_CANDIDATE`, `DETERMINISTIC_FALLBACK`, `OFFLINE_HEURISTIC`).
3. For each record, inspect:
   - Original `sanitizedContent`
   - Generated `aspectTags` (`serviceCategory`, `journeyStage`, `frictionCategory`, `aspectSentiment`) and `reportedRepeatBehavior`
   - Extracted `EvidenceSpan`s with exact character offsets `[startOffset:endOffset]`
   - Provenance badge (`classificationSource`, `modelIdentifier`)
4. Record a decision via `POST /api/classifications/[id]/review` (disabled in `READ_ONLY_PUBLIC_MODE`):
   - **Accept (`APPROVED_AS_IS`)** + optional note
   - **Correct (`REVISED_WITH_CORRECTIONS`)** + required correction note
   - **Reject (`REJECTED_OVERREACH`)** + required rejection reason

---

## 3. Evaluation & Accuracy Reporting Rules
- **No Fabricated Accuracy:** `computeProvenanceSplitEvaluation()` suppresses `overallAgreement`, `macroF1`, and `perClassMetrics` (`null`) whenever `humanLabeledCount === 0` (and suppresses `macroF1` when `n < 5`).
- **Automated vs. Human Metrics:** Automated checks (`evidenceSpanGroundingRate`, `abstentionRate`) are always reported separately from human-verified metrics.
