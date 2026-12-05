# AI Failure Analysis — Phase 5

> [!NOTE]
> **HONEST STATUS:** All 13 Stage 2 `gemini-3.5-flash-lite` classifications from Phase 4E are currently `PENDING_REVIEW` (`0` human reviews submitted yet). Rather than manufacturing failure examples, this document records the **observed real-world error modes** from our live diagnostic runs and the structured template for logging human corrections once review is completed.

## Observed Engineering & Classification Failure Modes (Real)
1. **Model Deprecation (HTTP 404 on `gemini-2.5-flash`):** Live API returned `404` for new users; resolved by upgrading default to `gemini-3.5-flash-lite` with `GEMINI_MODEL` env configurability.
2. **Transaction Pooler Prepared-Statement Collision (`42P05`):** Port `6543` PgBouncer required `pgbouncer=true`; resolved in `src/lib/db.ts`.
3. **App UX vs. Completed Service Conflation (Guarded by Phase 4D Audit):** App Store reviews (`EV-005`, `EV-006`, `EV-008`, `EV-013`) critique Ria chatbot, cancellation policies, and wallet expiry rather than completed core service execution; flagged for human review in `PHASE_4E_USER_REVIEW_QUEUE.md`.

## Human-Correction Log Template (Populate During Review)
| Record ID | Excerpt | AI Prediction | Human Correction | Why AI Was Wrong | Prompt/Taxonomy Fix |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *(Pending human review of 13 records)* | | | | | |
