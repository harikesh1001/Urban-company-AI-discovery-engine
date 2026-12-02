# Project Status — Urban Company Consumer Growth Discovery Engine

**Last Updated:** 2026-12-02  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`  
**Active Branch:** `main` (local checkpoint branch also created for handoff)  
**Target Database:** Dedicated Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`), initialized with all 19 MVP models.

## Completed Phases
- **Phase 3A (Revision 1):** Approved specifications in `docs/phase-3a/revision-1/`.
- **Phase 3B-1:**
  - Dedicated Supabase PostgreSQL database (`ainhpxoqbpjwtbizscek`) verified and initialized via `prisma db push` (19 models, 26 foreign keys, 53 indexes).
  - Scoped DB guard implemented in `src/lib/db.ts` and tested in `tests/unit/database_isolation.test.ts` (19 tests).
- **Phase 3B-2 (Core Foundations Implemented):**
  - Domain types (`src/types/index.ts`), Zod schemas (`src/lib/schemas.ts`), 5-factor scoring (`src/lib/scoring.ts`), deduplication/PII/URL/language helpers (`src/lib/deduplication.ts`), CSV export helpers (`src/lib/export-helpers.ts`), and `quality_checks.ts` (`journeyStage` alignment) refactored to Urban Company domain.
  - Ingestion service (`src/services/ingestion.ts`), hybrid classification service (`src/services/classification.ts`), research service (`src/services/research.ts`), and `READ_ONLY_PUBLIC_MODE` guard (`src/lib/api-guard.ts`).
  - Next.js App Router API routes under `src/app/api/*` (10 endpoints) and read-only/researcher tabbed UI (`src/app/page.tsx`).

## Current Gaps / Unfinished Work
1. **Interactive UI Write Forms:** `src/app/page.tsx` currently displays live database data across all 6 tabs, but does not yet include interactive UI forms/buttons for creating records, verifying provenance, submitting human reviews, or creating themes/questions/insights/opportunities from the browser.
2. **Real Public Source Collectors:** `ingestFeedbackBatch` is implemented for programmatic/API ingestion, but automated scrapers/connectors (Google Play, App Store RSS, Reddit, X/Twitter) are not yet wired.
3. **Gemini 2.5 Flash Live Testing:** `GEMINI_API_KEY` is not yet configured in `.env`, so classification currently uses `DETERMINISTIC_FALLBACK` (`confidenceScore: null`, `FALLBACK_DEGRADED`).
4. **Legacy File Cleanup:** `src/lib/metrics.ts`, `src/lib/sourceVerification.ts`, and `tests/unit/record_audit_verification.test.ts` still contain legacy code from the template baseline and should be refactored or retired.
5. **Authentication:** Local admin writes rely on `READ_ONLY_PUBLIC_MODE` env flag rather than session/role authentication.
