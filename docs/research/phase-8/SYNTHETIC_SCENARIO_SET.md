# Synthetic Customer Scenarios — Product Exploration & Edge-Case Testing

> [!WARNING]
> **SYNTHETIC TEST SCENARIOS ONLY:** None of the 6 scenarios below are real Urban Company customers or interviews. They exist solely to stress-test MVP workflows and edge cases.

1. **`SYN-SCEN-01` (AC Anchor + Post-Service Warranty Question):** Urban household booked AC servicing 45 days ago; cooling drops again. Tests warranty-window clarity vs. redo exclusion.
2. **`SYN-SCEN-02` (Satisfied Single-Category Salon User -> Plumbing Need):** Customer loves UC Salon at Home (`EV-010` pattern) and has a leaking tap 60 days later. Tests non-pushy cross-category discovery.
3. **`SYN-SCEN-03` (Post-Renovation Cleaning Value Skeptic):** Customer felt deep cleaning was pricey vs local maids (`EV-012` pattern). Tests transparent scope expectations without discounts.
4. **`SYN-SCEN-04` (Shared Household Decision-Maker):** Spouse booked UC electrician; partner manages bathroom cleaning. Tests shared household service history without sharing PII.
5. **`SYN-SCEN-05` (Support Bot Frustration Recovery):** Customer had a cancellation/policy dispute (`EV-006`/`EV-008` pattern). Tests clear human-escalation guidance without bot loops.
6. **`SYN-SCEN-06` (No Subsequent Need Within 90 Days):** Customer had a great AC service and genuinely has no other need for 120 days. Tests zero-spam guardrail (no artificial nudges).
