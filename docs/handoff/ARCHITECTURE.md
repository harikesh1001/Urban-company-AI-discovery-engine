# Architecture Overview

## Stack
- **Framework:** Next.js 15.5.28 (App Router, React 19, TypeScript)
- **ORM & DB:** Prisma 6.19.3 + Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`)
- **Validation:** Zod (`src/lib/schemas.ts`)
- **AI SDK:** `@google/genai` (`gemini-2.5-flash` with `<= 10 RPM` rate limiter and `DETERMINISTIC_FALLBACK`)
- **Testing:** Vitest 3.2.7

## Directory Map
- `prisma/schema.prisma`: Authoritative 19-model PostgreSQL schema.
- `src/lib/db.ts`: Scoped Supabase PostgreSQL connection guard (`UC_APPROVED_SUPABASE_PROJECT_REF`) exporting `prisma` and `db`.
- `src/lib/api-guard.ts`: `isReadOnlyPublicMode()` and `blockIfReadOnlyPublicMode()` (returns HTTP 403 when `READ_ONLY_PUBLIC_MODE=true`).
- `src/lib/schemas.ts`: Urban Company enums and Zod schemas (`ClassificationOutputSchema`, `ManualFeedbackInputSchema`).
- `src/lib/deduplication.ts`: `normalizeText`, `computeContentHash`, `computeRawIntegritySha256`, `createSourceScopedPseudonym`, `normalizeCanonicalUrl`, `detectLanguage`, `checkRecordCompleteness`, `sanitizePii`.
- `src/lib/scoring.ts`: `calculateUrbanCompanyOpportunityScore` (25% Severity, 25% Evidence Strength, 20% Repeat Impact, 15% Addressability, 15% Feasibility).
- `src/services/ingestion.ts`: `ingestFeedbackBatch` (creates/upserts `Source`, `SourceCollectionRun`, `SourceRecord`, `SourceOccurrence`).
- `src/services/classification.ts`: `classifySourceRecord`, `deterministicClassify`, `extractValidatedSpans` (writes `AIClassification`, `EvidenceSpan`, `AIInteractionLog`).
- `src/services/research.ts`: `listEvidenceRecords`, `verifyRecordProvenance`, `submitHumanReview`, `createResearchTheme`, `createProductOpportunity`.
- `src/app/api/`:
  - `GET /api/health`
  - `GET, POST /api/records`
  - `PATCH /api/records/[id]/verify`
  - `POST /api/classifications/[id]/review`
  - `GET, POST /api/themes`
  - `GET, POST /api/questions`
  - `GET, POST /api/insights`
  - `GET, POST /api/opportunities`
  - `GET /api/evaluation`
  - `GET /api/audit/qc`
- `src/app/page.tsx`: 6-tab researcher & read-only showcase UI.
