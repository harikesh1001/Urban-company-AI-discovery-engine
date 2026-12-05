# Product Overview — Home Care & Recovery Companion (Phase 9 MVP)

## 1. Purpose & Research Grounding
The **Home Care & Recovery Companion** (`/companion`) is an independent, customer-controlled prototype built for the provisionally selected Phase 8 opportunity (`OPP-1`: Customer-Controlled Post-Service Home Care & Recovery Companion, scored 84.0/100 in `docs/research/phase-8/OPPORTUNITY_COMPARISON.md`).

Instead of guessing demand or pushing unsolicited bookings, the MVP helps households preserve useful post-service records, track grounded recovery checklists, ask questions over their own saved history, and manage customer-chosen future household needs.

## 2. Core Architecture & Coexistence
- **Consumer MVP Route**: `/companion` (`src/app/companion/page.tsx`)
- **Discovery Engine Route**: `/` (`src/app/page.tsx`) remains intact with all 19 empirical research tables and 5,105 `SourceRecord`s preserved.
- **API Endpoints**:
  - `GET / POST / DELETE /api/companion/profile`
  - `GET / POST / PATCH / DELETE /api/companion/services`
  - `GET / POST / PATCH /api/companion/checklists`
  - `GET / POST / PATCH /api/companion/ask`
  - `GET / POST / PATCH / DELETE /api/companion/planner`
  - `GET / POST /api/companion/analytics`
- **Database Models (Additive)**: `HouseholdProfile`, `ServiceMemoryRecord`, `CareChecklistItem`, `CompanionInteraction`, `NextNeedPlan`, `ProductAnalyticsEvent`.

## 3. Explicit Scope Boundaries
- Independent educational prototype (not an official Urban Company integration).
- Zero discounts, coupons, memberships, pricing changes, auto-booking, or partner messaging.
- Strict household session isolation via HTTP-only `uc_companion_session` cookie (`SHA-256` token hash).
- Explicit `isDemo` flag separating synthetic demo households from real user sessions.
