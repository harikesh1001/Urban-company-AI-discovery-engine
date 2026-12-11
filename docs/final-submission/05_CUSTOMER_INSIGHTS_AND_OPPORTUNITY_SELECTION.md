# 05 — Customer Insights, Themes and Opportunity Selection

**Canonical Sources:** `docs/research/phase-2b/CUSTOMER_EXPERIENCE_INTELLIGENCE.md`, `docs/product/OPPORTUNITY_DECISION_REPORT.md`, `docs/research/phase-8/OPPORTUNITY_COMPARISON.md`, `src/services/discoverySynthesis.ts`

---

## A. Customer Themes (`n = 4,572` Eligible Empirical Records)

*Denominator & Multi-Label Note:* Counts below reflect unique `SourceRecord`s carrying each overlapping friction tag out of `4,572` eligible records (`8,489` verbatim `EvidenceSpan`s). All synthesized clusters are **exploratory** (`0` researcher-validated `ResearchTheme` rows persisted in PostgreSQL).

| # | Theme (`frictionCategory`) | Unique Records | Share of `4,572` | Key Journey & Category Context | Counterevidence / Positive Signal | Validation Status |
|---|---|---:|---:|---|---|---|
| 1 | **Service Execution Quality & Completion Gaps** (`SERVICE_QUALITY`) | **1,371** | 29.99% | `FULFILLMENT_DELIVERY` (`2,530`), `HOME_CLEANING` (`771`), `AC_APPLIANCE` (`324`) | `1,775` positive records praising thoroughness (`EV-002`, `EV-003`) | Exploratory |
| 2 | **Post-Service Warranty, Refunds & Support Loops** (`WARRANTY_SUPPORT`) | **935** | 20.45% | `POST_SERVICE` (`751`); chatbot loops (`"Ria"`), unresolved callbacks | `EV-002` (free ₹1,600 PCB warranty replacement honored) | Exploratory |
| 3 | **Arrival Delays, Slot Rescheduling & No-Shows** (`TIMING_DELAYS`) | **683** | 14.94% | `PRE_BOOKING` (`1,063`), last-minute cancellations | Positive punctuality reviews in `NONE_OR_PRAISE` | Exploratory |
| 4 | **Professional Conduct & Communication Friction** (`PROFESSIONAL_CONDUCT`) | **497** | 10.87% | Mixed polarity: polite pros vs. commission upselling | Strong conduct praise in `EV-003`, `EV-007` | Exploratory |
| 5 | **Add-On Pricing, Spare Parts & Surcharge Friction** (`PRICING_SURCHARGES`) | **352** | 7.70% | Spare-part quotes vs. MRP (`EV-005` / `EV-012`); under-captured in offline rules vs. `18.1%` Gemini | `EV-004` praises salon value vs. local parlours | Exploratory |
| 6 | **App UX, Booking Flow & Support Bot Loops** (`APP_UX`) | **168** | 3.67% | Payment gateway, OTP, bot-loop dead ends (`EV-006`) | High ratings for booking convenience (`EV-003`) | Exploratory |
| 7 | **Positive Service & Punctuality Signals** (`NONE_OR_PRAISE`) | **1,765** | 38.60% | Baseline strengths in hygiene, punctuality, polite execution | Directly challenges one-sided negative assumptions | Counterevidence anchor |
| 8 | **General / Uncategorized Mentions** (`OTHER_UNCATEGORIZED`) | **941** | 20.58% | Short or ambiguous reviews lacking explicit friction tags | Requires human qualitative review | Exploratory |

- **Longitudinal Repeat Signals (`n = 4,572`):** `EXPLICIT_NON_RETURN_REPORTED`: `176` | `REPEAT_BOOKING_EXPLICITLY_REPORTED`: `85` | `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`: `52` | `NO_REPEAT_INFORMATION`: `4,254`.

---

## B. Opportunity Prioritization & Sensitivity Analysis

### 1. Final 11-Criterion Decision Rubric (`OPPORTUNITY_DECISION_REPORT.md`, Max = `55`)
*(AI-assisted decision aid combining measured empirical counts with AI feasibility/value estimates; NOT independently validated market demand.)*

| Opportunity Candidate | Score (`/55`) | Full Corpus (`4,572`) | Non-Offline (`729`) | AI-Adjudicated (`150`) | Decision |
|---|---:|---:|---:|---:|---|
| **1. Home Care & Recovery Companion** | **52 / 55** | **1,780** (`SUPPORTED`) | **271** (`SUPPORTED`) | **41** (#1) | **SELECTED (Primary)** |
| **2. Direct Warranty & Damage Resolution Fast-Track** | **39 / 55** | `1,041` (`MIXED`) | `233` (`SUPPORTED`) | `25` (#2) | **Integrated Secondary** (Issue Resolution module) |
| **3. Pre-Visit Pricing & Rate-Card Transparency** | **35 / 55** | `352` (`MIXED`) | `117` (`MIXED`) | `19` (#3) | **Deferred** (hardware diagnostic variance) |

*(Note: Earlier Phase 8 screening in `OPPORTUNITY_COMPARISON.md` used the 5-factor `0–100` `scoring.ts` model and similarly ranked `OPP-1` #1 at `84.0 / 100` ahead of `OPP-2` `76.0`, `OPP-3` `72.0`, and `OPP-4` `62.0`.)*

```mermaid
flowchart LR
  E["4,572 Eligible Records<br/>(1,371 Quality + 935 Warranty + 1,775 Praise)"] --> S["4-View Sensitivity Analysis<br/>(#1 in Full, Non-Offline & AI-Adjudicated)"]
  S --> R["11-Criterion Rubric (52/55)<br/>High Feasibility, Zero UC Ops Dependency"]
  R --> D["Selected: Home Care & Recovery Companion<br/>(+ Secondary Issue Resolution Module)"]
```
*Title: Research-to-Opportunity Decision Flow | Source: `docs/product/OPPORTUNITY_DECISION_REPORT.md` | Limitation: AI-assisted scoring pending external customer demand validation.*

---

## C. Why Home Care & Recovery Companion Was Selected

1. **Ranks #1 Across All Four Sensitivity Views** (`1,780` full corpus, `271` non-offline, `41` AI-adjudicated).
2. **Bridges Both Failure & Strength Signals:** Addresses `SERVICE_QUALITY` (`1,371`) and `WARRANTY_SUPPORT` (`935`) gaps while converting Urban Company's `1,775` positive experiences into structured post-service continuity.
3. **High MVP Feasibility Without Operational Coupling:** Can be validated as a customer-controlled workspace without requiring live Urban Company dispatch, payment gateways, or CRM integrations.
4. **Remaining Uncertainties:** Assumes households will retain/enter service context or adopt post-visit checklists; requires real customer interviews and usability tests to confirm repeat-booking impact.
