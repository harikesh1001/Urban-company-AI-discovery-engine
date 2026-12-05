# AI Evidence Log & Failure Analysis — Phase 8

> [!NOTE]
> **NO INDEPENDENT HUMAN GROUND TRUTH YET:** All human-review counts remain `0` (`0` human-approved, `0` independently annotated Golden Set records). Comparisons below are **AI-assisted second-pass audits** (`second_pass_ai_review.csv`), not human ground-truth accuracy.

## Documented AI Failure & Edge-Case Patterns
1. **Behavioral Keyword False Positives (`18 / 347` Stage E candidates, `5.2%`):** Stage E keyword screening flagged `"call again"` (support callback) or `"local area"` as repeat/switching behavior; caught by `validateBehavioralCandidate` (`FALSE_POSITIVE_BEHAVIORAL_CLASSIFICATION`).
2. **App UX vs. Completed Service Conflation:** First-pass App Store classification can treat `"bot cancelled my order"` (`EV-006`) as service execution friction unless `Stage D` separates `BOOKING_OR_CANCELLATION` / `SUPPORT_OR_REFUND` (`1,239` combined) from `COMPLETED_SERVICE` (`1,394`).
3. **Second-Pass Disagreements (`8 / 20` in `second_pass_ai_review.csv`):** Primarily occurred where Gemini inferred `EXPLICIT_NON_RETURN_REPORTED` from 1★ anger (`"Worst app"`) while strict behavioral validation classified it as `EXPLICIT_NON_RETURN_INTENTION` or `UNKNOWN_OR_AMBIGUOUS`.
4. **Correctly Handled Insufficient Evidence:** Short reviews (`153` records) and InstaHelp-only reviews (`226` records) are cleanly excluded before Stage 2; Research Copilot returns `sufficientEvidence: false` when `n === 0` or excludes synthetic fixtures.
