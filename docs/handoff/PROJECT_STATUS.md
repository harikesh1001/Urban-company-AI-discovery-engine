# Project Status — Urban Company Consumer Growth Discovery Engine

**Last Updated:** 2026-12-02  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`  
**Active Branch:** `checkpoint/claude-handoff-20261202`  
**Target Database:** Dedicated Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`), live and verified with all 19 MVP models (zero schema changes needed).

## Completed Phases
- **Phase 3A (Revision 1):** Approved specifications in `docs/phase-3a/revision-1/`.
- **Phase 3B-1 / 3B-2 / 3B-3:** 19-model PostgreSQL schema, scoped DB guard with automatic `pgbouncer=true` on port `6543`, transactional evidence relationships (`ThemeVersion`, `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, `HumanReview`), `POST /api/classify`, and researcher UI.
- **Phase 3C (Real Evidence Discovery & Research Intelligence):**
  - **Workstream 1 (Manual-First Evidence Intake):** `ManualFeedbackInputSchema`, `ingestFeedbackBatch`, `/api/records`, and `src/app/page.tsx` support `GOOGLE_PLAY`, `APP_STORE`, `REDDIT`, `CONSUMER_FORUM`, `YOUTUBE_COMMENTS`, `TWITTER_X`, `DISCOVERY_INTERVIEW`, `MVP_USABILITY_TEST`, `SYNTHETIC_HARNESS`, `OTHER`, plus publication date, accessed date, context note, manual inspection flag, and explicit provenance states.
  - **Workstream 2 (Live Gemini Classification):** `gemini-3.5-flash-lite` (configurable via `GEMINI_MODEL`) verified live (`AI_CANDIDATE`, exact `EvidenceSpan` offsets, deterministic fallback preserved).
  - **Workstream 3 (Golden Set & Evaluation):** Implemented `src/services/evaluation.ts` and `POST /api/evaluation` (`ANNOTATE`, `RUN_EVALUATION`), suppressing `macroF1` for `n < 5`, never fabricating a second annotator or kappa, and surfacing sample limitations.
  - **Workstream 4 (Read-Only Research Copilot):** Implemented `src/services/copilot.ts` and `POST /api/copilot`, strictly querying only `VERIFIED_PUBLIC` and `GENUINE_INTERVIEW_NOTE` records, separating observations from interpretation, surfacing counterevidence, and handling insufficient evidence honestly.
  - **Workstream 5 (Researcher UI):** Enhanced `src/app/page.tsx` with manual-first intake, Golden Set annotation/evaluation, and Read-Only Research Copilot tabs.

## Remaining Work (Track A & Real Evidence Collection)
1. Collect ~20+ genuine public Urban Company reviews via the manual-first intake workflow and conduct 5–6 genuine discovery interviews (`GENUINE_INTERVIEW_NOTE`).
2. Annotate ~20 genuine records in the Golden Set and run `GENUINE_PUBLIC_GOLD_SET` evaluation.
3. Add session/role authentication before ever disabling `READ_ONLY_PUBLIC_MODE` on a public host.
