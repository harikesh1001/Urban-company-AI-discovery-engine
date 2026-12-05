# Phase 7 Execution Report

**Date:** 2026-12-02
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`

## 1. Source Identity & Corpus Totals (Direct PostgreSQL)
- Verified Apple App Store `1032480595` (`com.urbanclap.customer`, `Urban Company Limited`) and Google Play `com.urbanclap.urbanclap` (`Urban Company`); confirmed `1032488382` is `NOT_FOUND` (`0` records).
- **Cumulative Empirical Occurrences:** **8,674** (`0` synthetic).
- **Unique Normalized `SourceRecord`s:** **5,105** (`3,569` cross-locale/cross-sort duplicates linked cleanly).
- **Probes Blocked:** `consumercomplaints.in` (`HTTP 404`), `quora.com` (`HTTP 403`), `reddit.com` JSON (`HTTP 403`), `trustpilot.com` (anti-bot), `YOUTUBE_API_KEY` missing.

## 2. Validation of 347 Stage E Behavioral Candidates (`behavioral_validation.csv`)
- `CONFIRMED_EXPLICIT_REPEAT_REPORT`: **35** (`10.1%` of 347)
- `POSSIBLE_REPEAT_INSUFFICIENT_TEMPORAL`: **93** (`26.8%` of 347)
- `CONFIRMED_PROVIDER_SWITCH_REPORT`: **1** (`0.3%` of 347)
- `CONSIDERED_ALTERNATIVE_NO_SWITCH_ESTABLISHED`: **33** (`9.5%` of 347)
- `EXPLICIT_NON_RETURN_INTENTION`: **38** (`11.0%` of 347)
- `CONFIRMED_SUBSEQUENT_NON_RETURN`: **0** (`0.0%` — public reviews do not establish 90-day subsequent-need non-return)
- `UNKNOWN_OR_AMBIGUOUS`: **129** (`37.2%` of 347)
- `FALSE_POSITIVE_BEHAVIORAL_CLASSIFICATION`: **18** (`5.2%` of 347)

## 3. Classification & Second-Pass AI Review
- **Stage 2 Gemini 3.5 Flash Lite Classified:** **103** total (`102` `AI_CANDIDATE`, `1` `DETERMINISTIC_FALLBACK`, **`252` validated `EvidenceSpan`s**, **`114` `AIInteractionLog`s**, `0` human-approved).
- **Second-Pass AI Review (`second_pass_ai_review.csv`):** Exported `20` records (`AI_ASSISTED_SECOND_PASS`, explicitly NOT human ground truth).

## 4. Remaining Work Requiring User Participation
1. Independent human review & blind Golden Set annotation (`GOLDEN_SET_40_QUEUE.csv`).
2. **5–6 genuine `>= 90`-day Urban Company customer interviews** (`INTERVIEW_RECRUITMENT_PACK.md`) before selecting 1 validated problem and MVP.
