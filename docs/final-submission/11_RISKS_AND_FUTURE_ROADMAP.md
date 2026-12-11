# 11 — Risks, Limitations and Future Roadmap

---

## A. Risk Register

| Risk | Description | Impact | Existing Mitigation | Monitoring Signal | Outstanding Work |
|---|---|---|---|---|---|
| **AI Hallucination** | Inventing service dates, technician notes, or warranty coverage | High (trust loss) | Strict retrieval + `INSUFFICIENT_INFO` abstention + citation chips + safety escalation | `insufficientInfo` rate & audit logs | Expand human golden-set review |
| **Incomplete Household Records** | Sparse user-entered records limit AI recall | Medium | Honest abstention + inline prompts to add missing service details | Empty-record rate & abstention rate | Authorized booking-history sync |
| **Unnecessary Nudging / Maintenance** | Over-reminding erodes trust or feels promotional | Medium | User-controlled reminder dates only; zero upsell/discount nudges | Reminder dismissal / deletion rate | Real-user longitudinal feedback |
| **Privacy & Household Isolation** | Cross-household data leakage | High | HTTP-only SHA-256 session cookie + `householdId` query scoping + CSRF guard | `companion_security_isolation.test.ts` | Production pen-test before launch |
| **Public-Feedback Bias & Missing Non-Returners** | App reviews skew extreme; `4,254/4,572` lack repeat info | High | Explicit counterevidence (`1,775` positive) + denominator disclosures | Scope disclosures in all reports | Primary discovery interviews |
| **No Real-User Validation / Retention Attribution** | Zero external usability tests; no UC cohort linkage | High | Labeled as AI-simulated (`12/12`) & provisional opportunity | Pilot cohort tracking | External usability + controlled pilot |
| **Operational Integration Limitations** | Local tracker does not dispatch pros or sync UC CRM | Medium | Explicit disclaimers in Issue Tracker, Profile & Walkthrough | User confusion rate in testing | Feasible API integration post-pilot |

---

## B. Proposed Future Roadmap *(All Steps Proposed, Not Completed)*

```mermaid
flowchart LR
  R1["1. MVP Freeze & Beta Sync<br/>(Commit & verify ISS-01..08)"] --> R2["2. Primary Interviews<br/>(5–6 >=90d UC customers)"]
  R2 --> R3["3. External Usability Tests<br/>(n >= 3 target households)"]
  R3 --> R4["4. Expanded AI & WCAG Audit<br/>(HumanReview + axe-core)"]
  R4 --> R5["5. Controlled Pilot & Telemetry<br/>(Measure 90-Day Repeat Rate)"]
  R5 --> R6["6. Authorized UC Integration<br/>(Booking sync & live support)"]
```
*Title: Proposed Post-MVP Validation & Rollout Roadmap | Status: Proposed future work (none of Steps 2–6 have been executed).*

1. **MVP Stabilization:** Commit `ISS-01`–`ISS-08` and deploy verified preview/beta build upon authorization.
2. **Real Customer Interviews:** Conduct `5–6` interviews with repeaters and lapsed `>= 90`-day Urban Company customers.
3. **External Usability Testing:** Run moderated sessions with at least `3` target-segment households.
4. **Additional AI & Accessibility Evaluation:** Persist human golden-set reviews in PostgreSQL and complete a full WCAG 2.1 AA audit.
5. **Product Instrumentation & Controlled Pilot:** Measure leading indicators and evaluate **90-Day Repeat Booking Rate** impact against control cohorts.
6. **Potential Urban Company Integration:** Subject to authorization and feasibility, connect read-only booking history and live support status.
