# Phase 3A — Evaluation & Evidence Log Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-EVAL-3A-007-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R1`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Executive Summary & Epistemic Corrections

In Revision 1 (`3A-R1`), the evaluation architecture has been fundamentally corrected to eliminate fabricated accuracy figures, conflated metrics, and misrepresented benchmark datasets:
1. **Reclassification of the 20 Existing Examples:** The 20 illustrative records previously labeled "Golden Benchmark" (`GB-01`..`GB-20`) lack verifiable URLs, source IDs, publication dates, and provenance. They are hereby reclassified as **`SYNTHETIC_TEST_FIXTURE`** (`SYN-01`..`SYN-20`). They are strictly engineering/test fixtures—never public evidence or real evaluation accuracy.
2. **Separation of 5 Independent Evaluation Dimensions:** Exact verbatim substring matching (`Span Integrity`) is explicitly separated from `Claim Support`, `Classification Agreement`, `Source Verification`, and `Counterevidence Coverage`.
3. **Removal of Unsupported Numbers & "Zero Hallucination" Claims:** Previously stated unsupported improvements (`82.4% to 98.6%`, `74.1% to 92.5%`, `61.0% to 89.4%`) and "zero hallucination" claims are removed. Failure modes are framed strictly as **proposed evaluation scenarios** pending real measurement in Phase 3B/3D.
4. **Provisional Evaluation Targets:** Quantitative thresholds (e.g., Macro-$F_1 \ge 0.85$) are explicitly labeled **PROVISIONAL TARGETS** subject to genuine sample size and class balance once a real public gold set is built.

---

## 2. Five-Dimensional Evaluation Architecture

Evaluating an AI discovery engine requires measuring five distinct failure modes independently, because passing one dimension (e.g., verbatim quote matching) does NOT guarantee validity on another (e.g., semantic justification).

```mermaid
flowchart TB
    Eval["5-Dimensional Discovery Evaluation Framework"]
    D1["1. Span Integrity\n(Automated Substring Check:\nDoes quote exist verbatim in sanitized text?)"]
    D2["2. Claim Support\n(Human Semantic Audit:\nDoes the cited quote actually justify the conclusion/tag?)"]
    D3["3. Classification Agreement\n(AI vs. Human Gold Consensus:\nPer-class Precision, Recall, Macro-F1, Confusion Matrix)"]
    D4["4. Source Verification\n(Human Provenance Audit:\nIs the underlying URL authentic, faithful & UC-relevant?)"]
    D5["5. Counterevidence Coverage\n(Red-Team / Copilot Audit:\nWere conflicting records surfaced and preserved?)"]

    Eval --> D1
    Eval --> D2
    Eval --> D3
    Eval --> D4
    Eval --> D5
```

### Detailed Dimension Specifications

| Dimension | Question Answered | Measurement Method | Who Evaluates | Crucial Caveat |
| :--- | :--- | :--- | :--- | :--- |
| **1. Span Integrity** | Does extracted `exactText` appear verbatim at `[startOffset, endOffset]` in `SourceRecord.sanitizedContent`? | Deterministic substring match (`sanitizedContent.slice(start, end) === exactText`). | Automated TypeScript Validator | **Does NOT prove semantic support.** An AI can quote an exact real phrase out of context. |
| **2. Claim Support** | Does the cited `EvidenceSpan` actually justify the extracted classification, theme, or Copilot claim without overstating causality or inferring unstated churn? | Human semantic-support audit rubric (`SUPPORTED`, `OVERSTATED_INFERENCE`, `UNRELATED_QUOTE`, `CONTRADICTED`). | Human Reviewer (`RESEARCHER_REVIEWER`) | Replaces naive citation checks. **Unsupported Claim Rate** MUST measure both missing spans AND human-audited `OVERSTATED_INFERENCE` / `UNRELATED_QUOTE` rate. |
| **3. Classification Agreement** | How closely do AI multi-label classifications match adjudicated human gold labels? | Per-class sample counts (`n`), full confusion matrices, Precision, Recall, Macro-$F_1$, and abstention accuracy on `UNKNOWN` fields. | Automated Scorer against Genuine Gold Set | Provisional targets only until genuine gold set size ($n$) and class distribution are measured. |
| **4. Source Verification** | Is the cited source authentic, accurately captured, within scope, and promoted cleanly? | Audit sample verification of `SourceOccurrence` URLs, concordance notes, and `AuditEvent` trail. | Human Reviewer | Automated HTTP 200 checks alone count as 0% verified without human inspection. |
| **5. Counterevidence Coverage** | When themes or Copilot answers assert a friction driver, were contradictory or disconfirming records retrieved and cited? | Coverage ratio: % of evaluated themes/queries that retrieve available counterevidence and report uncertainty / `INSUFFICIENT_EVIDENCE` accurately. | Human Reviewer + Benchmark Prompts | Prevents confirmation bias on negative app-store reviews. |

---

## 3. Reclassified Synthetic Test Fixtures (`SYN-01` to `SYN-20`)

> [!WARNING]
> **STRICT PROHIBITION ON EMPIRICAL CLAIMS:** The 20 records below (`SYN-01` through `SYN-20`) are **`SYNTHETIC_TEST_FIXTURE`** records created for software engineering tests (schema parsing, deterministic offset validation, fallback behavior, and UI rendering).
> They **DO NOT** have real public URLs, original source IDs, or publication dates. They **MUST NOT**:
> - Count toward Urban Company research findings or theme evidence totals.
> - Be presented as a verified public corpus or genuine gold-set accuracy.
> - Support any product claim about Urban Company customers or 90-day repeat behavior.

| Fixture ID | Origin Provenance | Test Category | Target Journey Stage | Target Friction Tag | Test Text & Substring Fixture |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SYN-01** | `SYNTHETIC_TEST_FIXTURE` | `AC_APPLIANCE` | `FULFILLMENT_DELIVERY` | `PRICING_SURCHARGES` | *"Technician arrived 40 mins late and immediately demanded 1200 extra for gas filling, claiming app price only covered basic wash."* |
| **SYN-02** | `SYNTHETIC_TEST_FIXTURE` | `HOME_CLEANING` | `POST_SERVICE` | `SERVICE_QUALITY` | *"Booked kitchen deep clean. The counter was oily, tile grout untouched, and kitchen smelled like dirty water. Never rebooking."* |
| **SYN-03** | `SYNTHETIC_TEST_FIXTURE` | `SALON_SPA` | `FULFILLMENT_DELIVERY` | `PROFESSIONAL_CONDUCT` | *"Beautician kept pushing expensive facial add-ons for 20 minutes while doing waxing. Ruined the relaxing experience."* |
| **SYN-04** | `SYNTHETIC_TEST_FIXTURE` | `REPAIR_MAINTENANCE`| `POST_SERVICE` | `WARRANTY_SUPPORT` | *"Plumber fixed basin leak on Monday. Leaked again on Wednesday. UC support said revisit would take 4 days or pay extra."* |
| **SYN-05** | `SYNTHETIC_TEST_FIXTURE` | `AC_APPLIANCE` | `REBOOKING_INTENT` | `APP_UX` | *"Wanted to book second AC service after 45 days. App showed completely different pricing and no option to request same technician."* |
| **SYN-06** | `SYNTHETIC_TEST_FIXTURE` | `HOME_CLEANING` | `PRE_BOOKING` | `TIMING_DELAYS` | *"Had weekend party. Booked morning 8 AM slot. Slot automatically rescheduled twice to 2 PM without asking me."* |
| **SYN-07** | `SYNTHETIC_TEST_FIXTURE` | `SALON_SPA` | `POST_SERVICE` | `SERVICE_QUALITY` | *"Waxing burnt my skin on the upper lip. Took 2 weeks to heal. Raised ticket, only got automated bot apology."* |
| **SYN-08** | `SYNTHETIC_TEST_FIXTURE` | `REPAIR_MAINTENANCE`| `FULFILLMENT_DELIVERY` | `PROFESSIONAL_CONDUCT` | *"Electrician arrived without proper ladder or tester tool. Expected me to provide all equipment."* |
| **SYN-09** | `SYNTHETIC_TEST_FIXTURE` | `AC_APPLIANCE` | `POST_SERVICE` | `SERVICE_QUALITY` | *"Cleaned indoor unit but water started dripping down living room wall 3 hours later. Ruined wallpaper."* |
| **SYN-10** | `SYNTHETIC_TEST_FIXTURE` | `HOME_CLEANING` | `REBOOKING_INTENT` | `PRICING_SURCHARGES` | *"First bathroom clean was 399 on promo. Next month same bathroom clean showed 699 plus convenience fee. Decided to hire local maid."* |
| **SYN-11** | `SYNTHETIC_TEST_FIXTURE` | `SALON_SPA` | `DISCOVERY` | `APP_UX` | *"Very hard to tell the difference between Classic Pedicure and Luxe Pedicure in app descriptions. No ingredient info."* |
| **SYN-12** | `SYNTHETIC_TEST_FIXTURE` | `REPAIR_MAINTENANCE`| `FULFILLMENT_DELIVERY` | `TIMING_DELAYS` | *"Carpenter booked for 11 AM. Did not show up till 4 PM. Ruined my entire work from home day."* |
| **SYN-13** | `SYNTHETIC_TEST_FIXTURE` | `AC_APPLIANCE` | `REBOOKING_INTENT` | `TIMING_DELAYS` | *"Tried to book regular maintenance within 60 days. Nearest available slot was 9 days out during summer peak."* |
| **SYN-14** | `SYNTHETIC_TEST_FIXTURE` | `HOME_CLEANING` | `POST_SERVICE` | `PROFESSIONAL_CONDUCT` | *"Cleaners left wet dirty mops on my wooden dining chairs. Completely unprofessional behavior."* |
| **SYN-15** | `SYNTHETIC_TEST_FIXTURE` | `SALON_SPA` | `REBOOKING_INTENT` | `WARRANTY_SUPPORT` | *"Nail gel peeled off within 48 hours. Support refused repair unless I paid full visit charge again."* |
| **SYN-16** | `SYNTHETIC_TEST_FIXTURE` | `REPAIR_MAINTENANCE`| `PRE_BOOKING` | `PRICING_SURCHARGES` | *"App quotes ₹199 inspection fee, but technician charged ₹850 saying pipe fitting was complex."* |
| **SYN-17** | `SYNTHETIC_TEST_FIXTURE` | `AC_APPLIANCE` | `POST_SERVICE` | `WARRANTY_SUPPORT` | *"30-day cooling guarantee is a joke. Compressor stopped working 12 days after service. UC claimed external damage."* |
| **SYN-18** | `SYNTHETIC_TEST_FIXTURE` | `HOME_CLEANING` | `REBOOKING_INTENT` | `APP_UX` | *"No easy way to re-order the exact same sofa shampoo service. Had to re-select rooms, sizes, and cushions from scratch."* |
| **SYN-19** | `SYNTHETIC_TEST_FIXTURE` | `SALON_SPA` | `FULFILLMENT_DELIVERY` | `SERVICE_QUALITY` | *"Threading was uneven and cut my skin. Beautician was rushing because she had another appointment booked 30 mins later."* |
| **SYN-20** | `SYNTHETIC_TEST_FIXTURE` | `REPAIR_MAINTENANCE`| `POST_SERVICE` | `SERVICE_QUALITY` | *"Switchboard replacement caused circuit trip for entire floor. Had to call society electrician at midnight to restore power."* |

**Reporting Rule:** Automated test outputs executed on `SYN-01`..`SYN-20` MUST be labeled strictly as **`SYNTHETIC_FIXTURE_SMOKE_TEST`**, never as empirical benchmark accuracy.

---

## 4. Genuine Public Gold Set Specification (To Be Built in Phase 3B/3D)

Before evaluating real model performance, a genuine gold set MUST be constructed from real, manually inspected public records (`VERIFIED_PUBLIC`).

### 4.1 Mandatory Gold Record Metadata Schema
Every `GoldenSetRecord` MUST link to a genuine `SourceRecord` + `SourceOccurrence` containing:
1. `sourcePlatform` & `sourceType` (e.g., `GOOGLE_PLAY`, `APP_STORE`, `REDDIT`, `TWITTER_X`)
2. `originalSourceUrl` or verifiable external platform record ID (never fabricated or `null` for public records)
3. `publicationDate` (exact timestamp where platform exposes it, else explicitly `NULL` with `publicationDateUnknown = true`)
4. `collectionDate` (exact UTC timestamp of capture)
5. `sourceContentFidelityVerification`: Human concordance outcome (`EXACT_MATCH` | `PARTIAL_MATCH_PII_REDACTED`) + auditor notes
6. `relevantEvidenceSpans`: Exact character-offset substrings in `sanitizedContent` + semantic support check
7. `customerRelationshipType`: Explicit 7-value relationship classification
8. `reportedRepeatBehavior`: Explicit 7-value behavioral classification
9. `evidenceTier`: Must be `VERIFIED_PUBLIC` (or `GENUINE_INTERVIEW_NOTE` if a separate interview eval slice is explicitly segmented)
10. `independentAnnotatorLabels`: Separate `Annotation` entries keyed by real distinct `annotatorUserId` values
11. `adjudicationOutcome`: Final consensus label + disagreement rationale when annotators differ

### 4.2 Annotator Integrity & Statistical Reporting Rules
- **Two Real Independent Annotators:** Where team/peer capacity permits within the December 13 deadline, obtain two independent human labelers on the gold set before revealing AI predictions.
- **Zero Fabrication Rule:** **NEVER fabricate a second annotator** or copy-paste a single author's labels under two IDs. If only one human annotator is available, explicitly set `interAnnotatorAgreementKappa = null` and report `singleAnnotatorGoldSet: true`.
- **Mandatory Reporting Granularity:** Every `EvaluationRun` report on the genuine gold set MUST output:
  - Total records evaluated ($N$) and per-class sample counts ($n_c$).
  - Full confusion matrix per dimension.
  - Explicit caveat noting small-sample variance and class imbalance (for example, if $N = 20\text{–}40$ records, single misclassifications shift class $F_1$ by $10\text{–}30$ percentage points).
- **Provisional Targets:** Metrics such as `Macro-F1 >= 0.85`, `Span Integrity >= 0.95`, and `Human-Audited Unsupported Claim Rate < 0.05` are **PROVISIONAL TARGETS** for guidance only, not hardened statistical pass/fail guarantees unless sample size and class balance support them.

---

## 5. AI Evidence Log Schema (`AIInteractionLog`)

To preserve full transparency for the PM Fellowship submission, every LLM call (extraction, grouping review, synthesis, Copilot answer) and every deterministic fallback invocation is logged immutably:

| Field | Purpose | Requirement |
| :--- | :--- | :--- |
| `id` | Unique interaction ID | CUID2 / UUID |
| `promptType` | `EXTRACTION` \| `SYNTHESIS` \| `COPILOT_QUERY` \| `DETERMINISTIC_FALLBACK` | Required |
| `modelUsed` | Exact identifier (e.g., `gemini-2.5-flash` or `regex-fallback-v1`) | Required; never mislabel fallback as Gemini |
| `systemPromptVersion` | Prompt/schema version (`ClassificationVersion.versionCode`) | Required |
| `sanitizedPromptPayload` | Exact prompt sent (verified PII-free) | Required |
| `rawResponsePayload` | Unmodified JSON/text output returned | Required |
| `classificationSource` | `AI_CANDIDATE` \| `DETERMINISTIC_FALLBACK` | Required |
| `citedEvidenceSpanIds` | Array of cited `EvidenceSpan` IDs | Required |
| `humanReviewStatus` | `UNREVIEWED` \| `APPROVED` \| `CORRECTED` \| `REJECTED_OVERREACH` | Required for claim-support tracking |
| `failureOrCorrectionNote` | Logged error, HTTP 429 retry, or prompt bug notes | Required on error/correction |
| `executionTimeMs` / Tokens | Latency, input/output tokens, HTTP status | Required for quota tracking |

---

## 6. Illustrative Failure Scenarios & Proposed Evaluation Test Cases

*(Note: Previously presented case-study percentages `82.4%–98.6%`, `74.1%–92.5%`, and `61.0%–89.4%` were unsubstantiated by actual Phase 3B execution logs and have been removed. The scenarios below are **proposed evaluation test cases** to be executed and measured against genuine data in Phase 3B/3D.)*

### Scenario E-01: Paraphrased Span Generation (Span Integrity Failure)
- **Failure Mode:** LLM summarizes *"insisted on taking 500 cash"* as `"demanded 500 cash payment"`, failing exact substring alignment (`indexOf === -1`).
- **Evaluation Check:** Stage 9 deterministic validator flags `UNANCHORED_HALLUCINATION` and strips the quote rather than displaying a fabricated citation.
- **Proposed Test Case:** Measure `% of extracted spans failing exact offset match` on genuine gold set during Phase 3B/3D.

### Scenario E-02: Token Salience vs. Actual Service Performed (Classification Disambiguation)
- **Failure Mode:** Text like *"My AC power plug burnt out and the wall switch sparked; electrician replaced socket"* gets misclassified as `AC_APPLIANCE` instead of `REPAIR_MAINTENANCE` due to the token `"AC"`.
- **Proposed Test Case:** Include disambiguation edge cases in the genuine gold set and measure confusion between `AC_APPLIANCE` and `REPAIR_MAINTENANCE`.

### Scenario E-03: Polite Dissatisfaction vs. Unstated Repeat Behavior (Semantic Overreach)
- **Failure Mode:** Assigning `EXPLICIT_NON_RETURN_REPORTED` or high churn certainty simply because a review is negative, OR ignoring polite defection (*"service was nice, too pricey vs local parlor, going to regular salon"*).
- **Required Guardrail:** Decouple tone sentiment from `reportedRepeatBehavior`. Require explicit behavioral proof for non-return or switching; classify unstated future actions strictly as `NO_REPEAT_INFORMATION` or `AMBIGUOUS_BEHAVIOR`.

### Scenario E-04: Valid Quote Supporting an Invalid Causal Leap (Claim Support Failure)
- **Failure Mode:** AI cites a verbatim span `"technician was 20 mins late"` (passes Span Integrity = 100%) to justify the conclusion `"Customers permanently churn within 90 days due to punctuality"` (fails Claim Support audit).
- **Required Guardrail:** Flag as `OVERSTATED_INFERENCE` during human Claim Support review; Copilot must state what is observed vs interpreted vs unknown.
