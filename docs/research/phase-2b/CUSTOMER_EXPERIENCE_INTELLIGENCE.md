# Phase 2B — Complete Customer Experience Intelligence (`n = 4,572` Empirical Records)

**Corpus Scope:** `4,572` unique eligible empirical `SourceRecord`s (`640` `AI_CANDIDATE`, `89` `DETERMINISTIC_FALLBACK`, `3,843` `OFFLINE_HEURISTIC` `v2.2.0`), `8,489` verified verbatim `EvidenceSpan`s, `12` synthetic scenarios excluded.  
*Note: Category/friction/stage counts reflect overlapping multi-label tags across unique `SourceRecord`s (never mutually exclusive, never population-level prevalence, and never `EvidenceSpan` counts).*

---

## 1. Service Category & Journey Stage Distributions
- **Service Categories (Unique Records):** `OTHER_OR_UNSPECIFIED`: `2,959` (unnamed service in app/brand reviews) | `HOME_CLEANING`: `771` | `AC_APPLIANCE`: `324` | `SALON_SPA`: `247` | `REPAIR_MAINTENANCE`: `247` | `MULTI_CATEGORY`: `180`.
- **Customer Journey Stages (Unique Records):** `FULFILLMENT_DELIVERY`: `2,530` | `UNSPECIFIED_OR_AMBIGUOUS`: `1,064` | `PRE_BOOKING`: `1,063` | `POST_SERVICE`: `751` | `DISCOVERY`: `144` | `REBOOKING_INTENT`: `37`.

## 2. Sentiment & Polarity
- `NEGATIVE`: `2,190` | `POSITIVE`: `1,775` | `MIXED`: `392` | `NOT_EXPRESSED`: `846` | `NEUTRAL`: `71` | `UNCLEAR`: `1`.

## 3. Core Friction & Positive Themes (Observed Patterns vs. Hypotheses)
1. **Service Quality (`1,371` unique records):** Observed incomplete cleaning, faulty appliance installation, and rushed work during `FULFILLMENT_DELIVERY`. *Hypothesis:* Pre-completion verification checklists reduce missed-spot disputes.
2. **Warranty & Support (`935` records) & Communication:** Observed post-service leakage/recurrence, chatbot loops, and lack of direct human contact (`POST_SERVICE`: `751`). *Hypothesis:* Structured post-service recovery tracking reduces escalation churn.
3. **Timing & Scheduling (`683` records):** Observed late arrivals, last-minute cancellations, and slot unreliability (`PRE_BOOKING`: `1,063`).
4. **Professional Conduct (`497` records):** Observed mixed polarity—some technicians praised as courteous (`NONE_OR_PRAISE`: `1,765`), while others reported rudeness or commission-driven upselling.
5. **Pricing Transparency (`352` records):** Observed quote inflation, spare-part surprises, and unapplied discounts (under-captured in offline rules vs. `18.1%` in Gemini).
6. **App UX (`168` records):** Observed payment gateway gaps (international cards), login/OTP friction, and bot loops.
7. **Repeat Service Issues (`313` explicit longitudinal signals):** `EXPLICIT_NON_RETURN_REPORTED`: `176` | `REPEAT_BOOKING_EXPLICITLY_REPORTED`: `85` | `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`: `52` | `NO_REPEAT_INFORMATION`: `4,254` (silence never treated as churn).
8. **Positive Experiences & Contradictory Evidence (`1,775` positive / `392` mixed):** Customers consistently praise punctual, hygienic salon & AC professionals and easy app discovery—challenging one-sided negative assumptions.
9. **Unmet Customer Needs:** Post-service continuity (remembering what was serviced/when warranty expires), transparent itemized repair quotes, and direct human-backed warranty recovery.
