# Research Findings & Hypothesis Reassessment — Phase 4E

> [!IMPORTANT]
> **HUMAN REVIEW PENDING:** All 13 AI classifications (`gemini-3.5-flash-lite`) are currently `PENDING_REVIEW` (`0` human-approved, `0` Golden Set annotations completed, `0` primary interviews completed). AI interpretations below are provisional and must **not** be treated as human-validated findings.

## 1. Competing Hypothesis H1 — Service Execution & Continuity Uncertainty
- **Supporting Evidence IDs:** `EV-001` (AC compressor upsell without testing), `EV-012` (post-renovation deep cleaning inferior to 2 local maids at < half price).
- **Contradictory Evidence IDs:** `EV-002` (6–7 yr repeat AC + ₹1600 free PCB + ₹5k UC fix vs ₹50k local quote), `EV-003` (multi-category go-to), `EV-004` (3–4 yr repeat, 95% excellent), `EV-007`, `EV-010`, `EV-011`.
- **Direct Customer Observations:** Customers report both multi-year reliability across categories and acute single-visit diagnostic/value failures.
- **AI Interpretation (Provisional — `PENDING_REVIEW`):** `gemini-3.5-flash-lite` tagged `EV-001` and `EV-012` with negative execution/pricing spans and `EV-002`/`EV-003`/`EV-004` with `REPEAT_BOOKING_EXPLICITLY_REPORTED` spans.
- **Human-Reviewed Interpretation:** *Pending human review in `PHASE_4E_USER_REVIEW_QUEUE.md`.*
- **What Requires Customer Interviews:** How often technician assignment reset or fear of variable quality causes non-repeat within 90 days when a subsequent need arises.

## 2. Competing Hypothesis H2 — Post-Service Recovery & Policy/Support Trust
- **Supporting Evidence IDs:** `EV-005` (Ria chatbot offers cashback instead of solving issue), `EV-006` (bot cancels, callbacks never arrive), `EV-008` (undisclosed cancellation policy), `EV-013` (₹700 wallet expiry without reminder). *(Product after-sales `EV-009` excluded from core home-service cohort).*
- **Contradictory Evidence IDs:** `EV-002` (₹1600 PCB warranty replacement honored cleanly).
- **Direct Customer Observations:** App-store complainants describe chatbot loops and unexpected policy/wallet friction; `EV-002` reports successful warranty recovery.
- **AI Interpretation (Provisional — `PENDING_REVIEW`):** Tagged `APP_UX` / `WARRANTY_SUPPORT` negative spans on `EV-005`, `EV-006`, `EV-008`, `EV-013`.
- **Human-Reviewed Interpretation:** *Pending human review in `PHASE_4E_USER_REVIEW_QUEUE.md`.*
- **What Requires Customer Interviews:** Whether completed-booking customers experience support friction or if chatbot complaints come disproportionately from cancelled/disputed orders.

## 3. Competing Hypothesis H3 — Category-Bound Mental Model & Household Coordination
- **Supporting Evidence IDs:** `EV-010` (single-category massage), `EV-011` (single-category electrician fan work).
- **Contradictory Evidence IDs:** `EV-003` (leaking tap to full home repainting), `EV-004` (salon + bathroom/balcony cleaning + painting + carpenter).
- **Direct Customer Observations:** Some customers bridge across 4+ categories; single-service reviewers do not state whether they knew of or considered other UC categories.
- **Human-Reviewed Interpretation:** *Pending human review & primary interviews.*
- **What Requires Customer Interviews:** When a second need arises in a *different* category within 90 days, why do single-category users choose local providers instead of UC?
