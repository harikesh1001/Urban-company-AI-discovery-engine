# Phase 0 — Proposed Urban Company Research Taxonomy

**Date:** 2026-12-05  
**Purpose:** Multi-label experience taxonomy for Urban Company post-first-service discovery, preserving `1 SourceRecord = 1 unique customer record` while allowing multiple experience signals per record.

---

## 1. Epistemic Separation Rules (`VERIFIED` Design Principle)

Every field in the research model must explicitly distinguish:
1. **Observed Customer Statement:** Raw `EvidenceSpan.exactText` anchored to `SourceRecord.sanitizedContent`.
2. **Deterministic Calculation:** Deduplication counts, date buckets, source denominators, and evaluation metrics (`metrics.ts`).
3. **AI Interpretation:** `AIClassification` outputs (`classificationSource: "AI_CANDIDATE"` or `"DETERMINISTIC_FALLBACK"`), never presented as human-verified without a `HumanReview` row.
4. **Researcher Hypothesis:** `ResearchTheme` (`EXPLORATORY_DISCOVERY` vs `VALIDATED_RESEARCH`), `ResearchInsight`, `ProductOpportunity`, and `ResearchExperiment`.

---

## 2. Multi-Label Signal Taxonomy (Per `aspectTagsJson` Entry)

A single `SourceRecord` can emit `1..N` experience signals (`263` signals across `153` classified records already verified in DB) without inflating unique customer counts:

1. **Service Category (`serviceCategory`):**
   - `AC_APPLIANCE` (AC, fridge, washing machine, RO, geyser, microwave)
   - `HOME_CLEANING` (bathroom, kitchen, sofa, full-home deep cleaning)
   - `SALON_SPA` (salon at home, grooming, massage/spa)
   - `REPAIR_MAINTENANCE` (plumbing, electrical, carpentry, painting, pest control)
   - `MULTI_CATEGORY` (cross-category household visits)
   - `OTHER_OR_UNSPECIFIED`
2. **Customer Journey Stage (`journeyStage`):**
   - `DISCOVERY_BOOKING` | `PRICING_CHECKOUT` | `PRE_SERVICE_COORDINATION` | `FULFILLMENT_DELIVERY` | `POST_SERVICE_RECOVERY` | `SUPPORT_RESOLUTION` | `REPEAT_DECISION`
3. **Experience Type & Sentiment (`aspectSentiment`):**
   - `POSITIVE` | `NEGATIVE` | `MIXED` | `NEUTRAL`
4. **Problem Domain & Failure Mechanism (`frictionCategory` + `failureMechanism`):**
   - `SERVICE_QUALITY` (incomplete work, surface/appliance damage, inconsistent technician skill)
   - `PRICING_SURCHARGES` (unexpected add-on quotes, spare-part markups, cancellation fees)
   - `SUPPORT_REFUND` (chatbot loop, unresolved ticket, delayed/denied refund or re-service)
   - `SCHEDULING_RELIABILITY` (late arrival, no-show, last-minute reschedule)
   - `APP_CHATBOT_UX` (checkout/slot bug, forced app prompts)
   - `DISINTERMEDIATION_TRUST` (technician soliciting direct off-platform booking)
5. **Root Cause (`rootCause`):**
   - `PARTNER_EXECUTION_VARIANCE` | `TRANSPARENCY_GAP` | `POLICY_SUPPORT_FRICTION` | `ASSET_CONTEXT_LOSS` | `PLATFORM_UX_DEFECT` | `UNSPECIFIED`
6. **Customer Impact & Severity (`severity`: 1–5):**
   - `1` (Minor annoyance) to `5` (Safety hazard, property/appliance damage, or significant financial loss)
7. **Customer Response (`reportedRepeatBehavior`):**
   - `REPEAT_BOOKING_EXPLICITLY_REPORTED` | `EXPLICIT_NON_RETURN_REPORTED` | `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED` | `NO_REPEAT_INFORMATION` | `AMBIGUOUS_BEHAVIOR`
8. **Desired Outcome (`desiredOutcome`):**
   - `FIRST_TIME_RIGHT_EXECUTION` | `CLEAR_WARRANTY_RECOURSE` | `TRANSPARENT_UPFRONT_PRICING` | `POST_SERVICE_CARE_MEMORY` | `HUMAN_SUPPORT_ESCALATION`
9. **Evidence Confidence & Provenance:**
   - `evidenceConfidence`: `HIGH` (direct span + verified URL), `MEDIUM` (unverified candidate), `LOW` (ambiguous)
   - `provenanceTier`: `VERIFIED_PUBLIC` | `UNVERIFIED_PUBLIC_CANDIDATE` | `GENUINE_INTERVIEW_NOTE` | `SYNTHETIC_TEST_FIXTURE`

---

## 3. Monthly & Quarterly Reporting Denominators (`ASSUMPTION` / Proposed Standard)

- Always report **both** numerator and denominator:
  - *Corpus-wide share:* `X / 4,572 eligible active records` (or `X / N_month` for a given month).
  - *Classified-subset share:* `Y / 153 classified records` (must explicitly state the classified denominator so `3.35%` subset rates are never misrepresented as full-corpus rates).
  - *Source breakdown:* Separate `GOOGLE_PLAY`, `APPLE_APP_STORE`, `REDDIT`, and `YOUTUBE` denominators per month/quarter.
