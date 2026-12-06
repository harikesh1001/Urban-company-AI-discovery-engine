# Product Requirements Document (PRD) — Urban Company Home Care & Recovery Companion

**Owner:** Autonomous AI Product Discovery Engine  
**Status:** Approved for MVP Execution (Phase 3)  
**Target Surface:** `/companion` (Consumer-Facing Web & Mobile-First Application)

---

## 1. Executive Summary & Problem Statement
Urban Company customers experience strong baseline service execution (`1,775` positive empirical records), yet fragmented post-service memory, unverified job completion (`1,371` quality records), and opaque warranty/complaint follow-up (`935` warranty/support records) erode repeat trust (`176` explicit non-return reports). The **Home Care & Recovery Companion** gives households a single, persistent home-care workspace to track serviced appliances/rooms, verify pre-OTP completion checklists, log warranty terms, report post-service issues with structured status tracking, and plan upcoming seasonal maintenance.

## 2. Target Segments & Jobs-to-be-Done (JTBD)
- **Segment 1 — Repeat Multi-Service Households** (supported by `85` explicit repeat & `180` multi-category records): *"When my AC, RO, or bathroom needs periodic care, remember what was done, who fixed it, and when it's due next."*
- **Segment 2 — Post-Service Recovery Seekers** (supported by `751` post-service & `935` warranty records): *"When an issue resurfaces within warranty, let me report it with my service record and track resolution without looping through generic bots."*

## 3. Current-State vs. Future-State Journey
- **Current State:** Isolated bookings -> rushed OTP closure -> lost paper/SMS warranty details -> chatbot support loops -> switching to local technicians (`52` explicit switches).
- **Future State:** Household Home Profile -> Service Memory & Warranty Vault -> Pre-OTP Completion Checklist -> Post-Service Issue & Recovery Tracker -> Proactive Seasonal Care Planner -> Grounded Care Assistant.

## 4. Prioritized Backlog (RICE Framework)
*(Assumptions: Reach = % of active Companion households/month; Impact = 0.25–3; Confidence = 50–80% pending human validation; Effort = person-weeks.)*

| Priority | Feature | Reach | Impact | Confidence | Effort | RICE Score |
| :---: | --- | ---: | ---: | ---: | ---: | ---: |
| **P0** | Service Memory Log & Warranty Expiry Vault | 800 | 3.0 | 0.80 | 2 | **960** |
| **P0** | Pre-OTP Service Completion Checklist | 700 | 2.5 | 0.75 | 1.5 | **875** |
| **P0** | Post-Service Issue Reporting & Recovery Status Tracker | 400 | 3.0 | 0.70 | 2 | **420** |
| **P1** | Proactive Seasonal Care Planner & Due Reminders | 600 | 2.0 | 0.70 | 2 | **420** |
| **P1** | Household-Grounded Care AI Assistant | 500 | 2.0 | 0.65 | 2 | **325** |

## 5. Functional & Non-Functional Requirements
- **Functional (MVP Scope):** Household onboarding (with demo profile option), Service Memory CRUD + Warranty expiry tracking, Pre/Post-service interactive Checklists, **Post-Service Issue Reporting & Resolution Tracking** (demo workflow clearly labeled), Proactive Maintenance Planner, Demo Booking Preview, and Grounded Care AI.
- **Out of Scope:** Live Urban Company dispatch/partner GPS, real payment gateway/UPI, live UC CRM ticket sync, automated outbound SMS/WhatsApp.
- **Non-Functional:** Mobile-first responsive (`360px`–`1440px`), WCAG AA contrast & keyboard navigation, strict household cookie isolation (`companionHouseholdId`), explicit demo-mode disclosure, loading/empty/error/success states.
- **North-Star Metric:** **90-Day Verified Care Continuity Rate** (% of households completing >= 1 follow-up maintenance or verified checklist action within 90 days of service).
- **Key Risks & Assumptions:** Assumes households will log or sync service history; human validation of the 150-record sample remains required before population-level ROI claims.
