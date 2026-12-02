# Project Status — Urban Company Consumer Growth Discovery Engine

**Last Updated:** 2026-12-02  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`  
**Active Branch:** `checkpoint/claude-handoff-20261202`  
**Target Database:** Dedicated Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`), live and verified with all 19 MVP models.

## Completed Phases
- **Phase 3A (Revision 1):** Approved specifications in `docs/phase-3a/revision-1/`.
- **Phase 3B-1:** Dedicated Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`) initialized with 19 models, 26 foreign keys, and 53 indexes; scoped DB guard (`src/lib/db.ts`).
- **Phase 3B-2 & Phase 3B-3 (Functionally Complete & E2E Verified):**
  - `src/lib/db.ts` automatically appends `pgbouncer=true` on port `6543` Supabase Transaction Pooler connections to prevent Prisma `42P05` prepared-statement errors.
  - Transactional (`prisma.$transaction` with `maxWait: 10000, timeout: 25000`) persistence for `ThemeVersion`, `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and `HumanReview` with reference validation and duplicate-pair prevention (`src/services/research.ts`).
  - `POST /api/classify` endpoint added (`src/app/api/classify/route.ts`) alongside all 10 existing API routes, enforcing `READ_ONLY_PUBLIC_MODE` HTTP 403 write blocking.
  - Fixed all UI field mismatches in `src/app/page.tsx` (`sanitizedContent`, `aspectTagsJson`, `directObservationSummary`, `calculatedPriorityScore`) and added interactive researcher controls across Evidence, Classification Review, Themes, Questions & Insights, Opportunities, and Evaluation/AI Log tabs.
  - Verified 0 legacy `groww|sebi|mutual.fund|nifty|sip ` references in `src/` and `tests/`.
  - Executed full 17-step live Supabase synthetic E2E workflow test (`SYNTHETIC_TEST_FIXTURE`) with clean teardown.

## Remaining Work
1. **Real Public Source Collectors & Track A:** Implement automated public collectors (Google Play, App Store RSS, Reddit) and collect genuine Urban Company reviews + 5–6 primary discovery interviews.
2. **Live Gemini 2.5 Flash Testing:** Add `GEMINI_API_KEY` to `.env` to test live Gemini classification (currently runs in `DETERMINISTIC_FALLBACK` mode).
3. **Evaluation Runner & Copilot:** Implement `POST /api/evaluation` Golden Set runner and read-only research Copilot.
4. **Admin Authentication:** Add session/role authentication before exposing researcher write controls beyond localhost (`READ_ONLY_PUBLIC_MODE=true` blocks all public writes).
