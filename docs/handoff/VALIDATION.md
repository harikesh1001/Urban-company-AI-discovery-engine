# Validation & Verification Record

**Verified On:** 2026-12-02  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`

## Automated Checks
1. **`npx prisma validate`:** Passed.
2. **`npx prisma generate`:** Passed (Prisma Client v6.19.3).
3. **`npx tsc --noEmit`:** Passed (0 errors).
4. **`npx vitest run` (8 files, 63 tests):** **63/63 passed**:
   - `tests/unit/database_isolation.test.ts` (19 tests)
   - `tests/unit/record_audit_verification.test.ts` (16 tests)
   - `tests/unit/deduplication.test.ts` (10 tests)
   - `tests/unit/schemas.test.ts` (5 tests)
   - `tests/unit/research_evidence_persistence.test.ts` (4 tests)
   - `tests/unit/evaluation_and_copilot.test.ts` (4 tests)
   - `tests/unit/classification_span_pii.test.ts` (3 tests)
   - `tests/unit/ingestion_provenance.test.ts` (2 tests)
5. **`npx next build`:** Passed (all 14 routes compiled and built cleanly).

## Live Phase 3C Supabase + `gemini-3.5-flash-lite` E2E Verification
- Executed against live Supabase (`ainhpxoqbpjwtbizscek`) and live Gemini API (`gemini-3.5-flash-lite`) using `SYNTHETIC_TEST_FIXTURE`:
  - `classificationSource`: `AI_CANDIDATE`
  - `modelIdentifier`: `gemini-3.5-flash-lite`
  - `validatedSpanCount`: `2`
  - `GoldenSetRecord` + `EvaluationRun` (`SYNTHETIC_FIXTURE_SMOKE_TEST`): `evalTotalRecords: 1`, `evalSpanIntegrityRate: 1`
  - `Research Copilot` synthetic exclusion check: `copilotSampleSizeExcludingSynthetic: 0`, `copilotSufficientEvidence: false`
  - Synthetic fixture records cleaned up cleanly after verification.
