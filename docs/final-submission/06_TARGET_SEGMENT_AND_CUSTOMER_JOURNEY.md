# 06 — Target Segment and Customer Journey

**Canonical Sources:** `docs/research/phase-2b/CUSTOMER_EXPERIENCE_INTELLIGENCE.md`, `docs/product/PRODUCT_REQUIREMENTS_DOCUMENT.md`, `src/services/journeyIntelligence.ts`

---

## A. Target Customer Segment (Corpus-Derived Hypothesis)

> **Epistemic Boundary:** Primary customer interviews were skipped. The segment definition below is a **corpus-derived hypothesis** grounded in observable service-category and journey signals—not an interview-validated demographic persona.

- **Target Segment Hypothesis:** **Repeat multi-service households & recurring-appliance owners** who manage AC/appliances (`324` records), home cleaning (`771` records), repairs (`247` records), or multiple categories (`180` records), and who experience post-service continuity or recovery needs (`751` `POST_SERVICE` records, `85` explicit repeat reports, `176` explicit non-return reports, `52` alternative-provider switches).
- **What Is NOT Claimed:** No age, income, gender, or city-tier segmentation is inferred because `platformMetadataJson` lacks demographic/location fields.

---

## B. Customer Journey Analysis (`n = 4,572` Unique Records)

Observed journey stages (`journeyIntelligence.ts`, non-double-counted per stage):
- `FULFILLMENT_DELIVERY`: **2,530**
- `UNSPECIFIED_OR_AMBIGUOUS`: **1,064**
- `PRE_BOOKING`: **1,063**
- `POST_SERVICE`: **751**
- `DISCOVERY`: **144**
- `REBOOKING_INTENT`: **37**

```mermaid
flowchart LR
  J1["1. Discovery & Pre-Booking<br/>(144 + 1,063 records)<br/>Pain: Slot delays (683), unclear policies"] --> J2["2. Service Delivery<br/>(2,530 records)<br/>Pain: Rushed/incomplete work (1,371)"]
  J2 --> J3["3. Post-Service Continuity<br/>(751 records)<br/>Pain: Lost dates, notes & warranty terms"]
  J3 --> J4["4. Issue Recovery & Rebooking<br/>(37 explicit rebook, 176 non-return)<br/>Pain: Support/bot loops (935)"]
```
*Title: Empirical Customer Journey & Friction Map | Unit: Unique `SourceRecord`s | Source: `src/services/journeyIntelligence.ts` | Limitation: Public review sample under-represents silent non-returners.*

| Journey Stage | Customer Need | Observed Friction & Workarounds | Product Opportunity |
|---|---|---|---|
| **Pre-Booking & Scheduling** | Reliable slot & transparent scope | Arrival delays/cancellations (`683`); keeping local backups | Clearer service history before rebooking |
| **Service Execution** | Complete, careful work | Rushed/incomplete tasks (`1,371`); spare-part disputes (`352`) | Post-service verification checklists |
| **Post-Service Memory & Care** | Know what was done & when care is due | Scattered SMS/invoices; forgotten warranty dates | Structured Service Memory + user-set reminders |
| **Issue Recovery & Follow-Up** | Fast, transparent resolution | Bot loops (`"Ria"`), unreturned callbacks (`935`); switching to local pros (`52`) | 5-stage local Recovery Tracker + grounded AI recall |

---

## C. Future Validation Needed for Segment Confirmation

1. Conduct `5–6` semi-structured interviews with verified `>= 90`-day Urban Company customers (repeaters vs. lapsed single-service users).
2. Validate whether households actively maintain manual Service Memory or require automated booking-history import to sustain 90-day engagement.
