# 10 — Product Metrics and Measurement Framework

**Canonical Source:** Official Fellowship Assignment North Star Definition (`README.md`, `PRODUCT_REQUIREMENTS_DOCUMENT.md` reconciled)

---

## A. North Star Metric: 90-Day Repeat Booking Rate

> **Reconciliation Note:** An earlier draft PRD (`docs/product/PRODUCT_REQUIREMENTS_DOCUMENT.md`) proposed a proxy metric (*90-Day Verified Care Continuity Rate*). The authoritative **assignment North Star** is **90-Day Repeat Booking Rate**, defined below.

$$\text{90-Day Repeat Rate} = \frac{\text{Eligible customers with a qualifying repeat booking within 90 days}}{\text{Eligible customers with an anchor completed booking}} \times 100$$

- **Anchor Event:** Customer's first completed core-category booking in the selected cohort month.
- **Qualifying Repeat Event:** Any subsequent qualifying completed core-category booking within `90` days of the anchor completion date.
- **Explicit Exclusions:** `InstaHelp`, redos, warranty claims, and refunded bookings.
- **Current Availability:** **Cannot be calculated locally** — requires Urban Company production booking/cohort backend access. No baseline rate or uplift is invented.

```mermaid
flowchart TB
  NS["North Star: 90-Day Repeat Booking Rate<br/>(Requires UC Backend Cohort Telemetry)"]
  NS --> L1["Service Memory Recall<br/>(Service records viewed/saved)"]
  NS --> L2["Post-Service Care<br/>(Checklist completion & reminders set)"]
  NS --> L3["Recovery Transparency<br/>(Issue updates & resolution clarity)"]
  NS --> L4["Grounded AI Utility<br/>(Grounded answers vs. abstention rate)"]
```
*Title: North Star Metric Tree | Source: Assignment Specification & `ProductAnalyticsEvent` schema | Limitation: Leading indicators do not prove repeat-booking lift without controlled pilot.*

---

## B. Leading Indicators & Guardrail Metrics (Instrumentation Status)

| Metric Category | Metric | Instrumentation Status |
|---|---|---|
| **Leading Indicator** | Service history access / records created (`SERVICE_MEMORY_CREATED`) | **Currently measurable** in `ProductAnalyticsEvent` (prototype/demo scope only) |
| **Leading Indicator** | Care checklist completion (`CHECKLIST_TOGGLED`) & reminder creation (`PLAN_CREATED`) | **Currently measurable** in `ProductAnalyticsEvent` |
| **Leading Indicator** | Recovery tracker usage & issue updates | **Proposed instrumentation** (partial via checklist events) |
| **Leading Indicator** | AI Companion grounded answers (`AI_QUESTION_SUBMITTED`) & task completion | **Currently measurable** (`answerClassification` logged) |
| **Guardrail** | Unsupported AI answer rate & abstention rate (`INSUFFICIENT_INFO`) | **Currently measurable** in `CompanionInteraction` |
| **Guardrail** | Safety escalation trigger rate (`SAFETY_ESCALATION`) | **Currently measurable** in `CompanionInteraction` |
| **Guardrail** | Unnecessary reminders, complaints & privacy incidents | **Proposed instrumentation** / requires production telemetry |
| **Outcome** | **90-Day Repeat Booking Rate** (excluding InstaHelp, redos, warranty, refunds) | **Requires UC backend access** (cannot be computed today) |
