# Validation & Verification Record

**Verified On:** 2026-12-02  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`

## Automated Checks
1. **`npx prisma validate`:** Passed.
2. **`npx prisma generate`:** Passed (Prisma Client v6.19.3).
3. **`npx tsc --noEmit`:** Passed (0 errors).
4. **`npx vitest run` (full test directory — 7 files, 58 tests):** **58/58 passed**:
   - `tests/unit/database_isolation.test.ts` (19 tests)
   - `tests/unit/record_audit_verification.test.ts` (16 tests)
   - `tests/unit/deduplication.test.ts` (10 tests)
   - `tests/unit/schemas.test.ts` (5 tests)
   - `tests/unit/research_evidence_persistence.test.ts` (4 tests)
   - `tests/unit/ingestion_provenance.test.ts` (2 tests)
   - `tests/unit/classification_span_pii.test.ts` (2 tests)
5. **`npx next build`:** Passed (all 13 routes compiled and built cleanly).

## Live Supabase E2E Verification (Synthetic Fixtures Only)
- Executed all 17 steps against live Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`, `PostgreSQL 17.12`) using `SYNTHETIC_TEST_FIXTURE` / `SYNTHETIC_HARNESS`:
  - Ingestion + PII redaction + provenance preservation: **Passed**
  - Deterministic classification + exact character-offset `EvidenceSpan` validation: **Passed** (`span1Valid: true`, `span2Valid: true`)
  - Human review (`APPROVED_AS_IS`): **Passed**
  - `ResearchTheme` + `ThemeVersion` + `ThemeEvidence` (supporting + contradicting): **Passed** (`themeEvidencePersisted: 2`)
  - `ResearchQuestion` + `ResearchInsight` + `InsightEvidence` (supporting + counter): **Passed** (`insightEvidencePersisted: 2`)
  - `ProductOpportunity` + `OpportunityEvidence` + 5-factor score (`83`): **Passed** (`opportunityEvidencePersisted: 1`)
  - Invalid-reference transaction rollback check: **Passed** (`invalidRefRejected: true`)
  - `AIInteractionLog` persistence + fresh retrieval + synthetic cleanup: **Passed**
