# Validation & Verification Record

**Verified On:** 2026-12-02  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`

## Checks Executed
1. **Prisma Schema Validation (`npx prisma validate`):** Passed.
2. **Prisma Client Generation (`npx prisma generate`):** Passed (Prisma Client v6.19.3).
3. **TypeScript Check (`npx tsc --noEmit`):** Passed (0 errors).
4. **Unit Tests (`npx vitest run` on 5 Urban Company test files):** **38/38 passed** across:
   - `tests/unit/database_isolation.test.ts` (19 tests)
   - `tests/unit/deduplication.test.ts` (10 tests)
   - `tests/unit/schemas.test.ts` (5 tests)
   - `tests/unit/ingestion_provenance.test.ts` (2 tests)
   - `tests/unit/classification_span_pii.test.ts` (2 tests)
   - *Note:* Legacy `tests/unit/record_audit_verification.test.ts` from Nov 30 baseline was excluded from this targeted run and needs refactoring/retirement.
5. **Production Build (`npx next build`):** Passed (all 12 routes compiled and built; ESLint devDependency not installed so ESLint step was skipped by Next.js).

## Environment Requirements (`.env` — gitignored, never committed)
- `DATABASE_URL` (Supabase transaction pooler port 6543 with `sslmode=require`)
- `DIRECT_URL` (Supabase session/direct port 5432 with `sslmode=require`)
- `UC_APPROVED_SUPABASE_PROJECT_REF="ainhpxoqbpjwtbizscek"`
- `ALLOW_REMOTE_DATABASE="true"`
- `NODE_ENV="development"`
- Optional: `GEMINI_API_KEY` (for live `gemini-2.5-flash` classification)
- Optional: `READ_ONLY_PUBLIC_MODE="true"` (for public read-only deployment)
