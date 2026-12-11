# 07 — Product Requirements and Solution Rationale

**Canonical Sources:** `docs/product/PRODUCT_REQUIREMENTS_DOCUMENT.md`, `src/components/companion/*`, `src/services/companion/*`

---

## A. Product Vision & Principles

**Vision:** Provide a calm, **customer-controlled post-service home care and recovery workspace** where households retain service history, verify maintenance, track service issues, and get grounded AI answers.

**Core Principles:**
1. **Customer Control:** Users own their records, checklists, and reminder dates—zero unsolicited nudges or automatic bookings.
2. **Service Memory:** Centralize appliance/service history, technician notes, and warranty expiry dates.
3. **Transparency & Provenance:** Separate customer-entered/demo records from AI suggestions; disclose prototype boundaries clearly.
4. **Grounded AI & Honest Abstention:** Retrieve saved household records, issues, and reminders before answering; abstain (`Information not saved`) when missing rather than fabricating.
5. **Safety Escalation:** Never diagnose electrical, gas, plumbing, or structural hazards (`SAFETY_ESCALATION`).

---

## B. Core MVP Capabilities & User Journeys

1. **Service History & Appliance Memory (`My Home → My Services`):** Chronological service cards, category filters (`All`, `AC & appliances`, `Cleaning`, `Repairs`, `Salon & other`), search, full-screen Service Details, and Add/Edit/Delete bottom sheets with inline validation.
2. **Warranty Visibility:** Saved warranty notes and expiry dates on cards & details, with automatic `Warranty expired YYYY-MM-DD` labeling for past dates and explicit provider-terms disclaimer.
3. **Maintenance Checklists & Reminders (`My Home → Care`):** Interactive `role="checkbox"` post-service verification checklists with optimistic updates and user-chosen `NextNeedPlan` reminders.
4. **Issue Tracking & 5-Stage Recovery (`My Home → Issues`):** Expandable issue cards (`1. Reported → 2. Details → 3. Action → 4. Follow-up → 5. Resolved`) with stage guidance, follow-up notes, and explicit local-only tracker disclosure.
5. **AI Companion (`AI Companion`):** Persistent chat composer, horizontally scrollable suggested prompts, grounded answers across saved services, open issues, and upcoming reminders, expandable source citations, and honest abstention.
6. **Interactive Guided Walkthrough:** 4 action-driven, auto-advancing scenarios (`Service History`, `Maintenance`, `Issue Resolution`, `AI Companion`) with a synchronized **"Why This Feature Matters"** Product Value panel.

---

## C. Explicit Scope Boundaries (What the MVP Does NOT Do)

- **No** automatic bookings or recurring subscription charges.
- **No** discounts, coupons, memberships, or pricing experiments.
- **No** live Urban Company technician dispatch, partner messaging, or GPS tracking.
- **No** live Urban Company customer-support CRM ticket submission or payment/UPI gateway.

---

## D. Feature-to-Research Traceability Matrix

| Customer Problem | Research Evidence / Hypothesis | Product Capability | Intended Outcome |
|---|---|---|---|
| Lost visit dates, notes & warranty details | `WARRANTY_SUPPORT` (`935`), `POST_SERVICE` (`751`) + *Hypothesis* on memory continuity | Service Memory & Expired Warranty Vault | Reduced uncertainty before repeat bookings |
| Rushed/incomplete post-visit checks | `SERVICE_QUALITY` (`1,371`) + *Hypothesis* on verification | Post-Service Care Checklists & User Reminders | Planned upkeep instead of reactive repairs |
| Opaque complaint & chatbot loops | `WARRANTY_SUPPORT` (`935`), `APP_UX` (`168`) | Expandable 5-Stage Issue Resolution Tracker | Clearer recovery status & retained context |
| Effort of searching across records | *Product Hypothesis* (grounded conversational recall) | AI Companion w/ Citations & Abstention | Fast, trustworthy household answers |
