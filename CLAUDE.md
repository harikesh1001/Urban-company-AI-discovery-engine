# CLAUDE.md — Urban Company Consumer Growth Discovery Engine

## 1. Project Identity & Business Objective
- **Project:** Urban Company Consumer Growth Discovery Engine
- **Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`
- **Business Objective:** Improve **90-day repeat booking** for Urban Company core home services through customer-side, digital/zero-discount product discovery grounded in verifiable customer feedback and primary discovery interviews.
- **Sibling Workspace Isolation (CRITICAL):** The parent directory `/Users/harikesh/Downloads/grad 1/` contains a separate **Jayshu devotional project**. **NEVER** inspect, modify, or connect to the parent Jayshu devotional project, its `.env` files, or its database.

## 2. Approved Product Constraints & Research Principles
1. **Customer-Side, Zero-Discount Focus:** Solutions must target customer-side digital product improvements (no price discounting, no partner supply/commission changes).
2. **Epistemic Integrity:** Never fabricate research evidence, customer interviews, human annotations, or evaluation metrics.
3. **Strict Provenance Separation:**
   - Every ingested record defaults to `UNVERIFIED_PUBLIC_CANDIDATE` until researcher-verified (`VERIFIED_PUBLIC` or `GENUINE_INTERVIEW_NOTE`).
   - `SYNTHETIC_TEST_FIXTURE` and `RECONSTRUCTED_EXAMPLE` records must remain strictly isolated from genuine research analytics.
   - Distinguish `EXPLORATORY_DISCOVERY` from `VALIDATED_RESEARCH` across themes, insights, and opportunities.
   - Themes, insights, and opportunities must cite exact `sourceOccurrenceId` records (including both `SUPPORTING` and `COUNTEREVIDENCE`).
4. **Customer Privacy (PII Protection):**
   - Sanitize PII (`sanitizePii` in `src/lib/deduplication.ts`) before persistence (`SourceRecord.sanitizedContent`).
   - Use source-scoped pseudonyms (`createSourceScopedPseudonym`) for `SourceOccurrence.authorPseudonym`.
   - Never persist raw emails, phone numbers, or unredacted personal identifiers.

## 3. Data Architecture (19-Model PostgreSQL Core)
- **Provider:** PostgreSQL ONLY (dedicated Supabase project ref `ainhpxoqbpjwtbizscek`).
- **Schema File:** `prisma/schema.prisma` (matches `docs/phase-3b/PROPOSED_19_MODEL_POSTGRES_SCHEMA.prisma`).
- **19 Active Models:**
  - *Ingestion & Provenance:* `Source`, `SourceCollectionRun`, `SourceRecord`, `SourceOccurrence`
  - *Classification & Review:* `EvidenceSpan`, `AIClassification`, `HumanReview`
  - *Synthesis & Prioritization:* `ResearchTheme`, `ThemeVersion`, `ThemeEvidence`, `ResearchQuestion`, `ResearchInsight`, `InsightEvidence`, `ProductOpportunity`, `OpportunityEvidence`
  - *Evaluation & AI Audit:* `GoldenSetRecord`, `EvaluationRun`, `EvaluationResult`, `AIInteractionLog`
- **12 Deferred Entities:** Intentionally omitted from MVP schema (see `docs/phase-3a/revision-1/PHASE_3A_DOMAIN_MODEL.md`). Do not add them unprompted.

## 4. Database Connection Guard (`src/lib/db.ts`)
- Both `DATABASE_URL` (port `6543` pooler) and `DIRECT_URL` (port `5432`) are **independently validated** against `UC_APPROVED_SUPABASE_PROJECT_REF` (`ainhpxoqbpjwtbizscek`) and `sslmode=require`.
- Deceptive hostnames, parent devotional database hosts, unrelated Supabase projects, and broad `ALLOW_PRODUCTION_DB_IN_DEV=true` bypasses are **rejected**.
- **Never** print, log, or commit `.env`, `DATABASE_URL`, `DIRECT_URL`, or API keys.

## 5. Authoritative Specifications & Handoff Docs
- **Phase 3A Specs (Source of Truth):** `docs/phase-3a/revision-1/` (especially `PHASE_3A_DOMAIN_MODEL.md`, `PHASE_3A_AI_PIPELINE_SPEC.md`, `PHASE_3A_API_AND_SERVICE_BOUNDARIES.md`, `PHASE_3A_SECURITY_AND_PRIVACY.md`, `PHASE_3A_IMPLEMENTATION_ROADMAP.md`).
- **Phase 3B Schema:** `docs/phase-3b/PROPOSED_19_MODEL_POSTGRES_SCHEMA.prisma` and `prisma/schema.prisma`.
- **Handoff Docs:** `docs/handoff/PROJECT_STATUS.md`, `ARCHITECTURE.md`, `NEXT_TASKS.md`, `DECISIONS.md`, `VALIDATION.md`.

## 6. Essential Commands
Run all commands from `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`:
- `npx prisma validate` — Validate Prisma schema
- `npx prisma generate` — Regenerate Prisma Client (`../node_modules/@prisma/client`)
- `npx tsc --noEmit` — TypeScript typecheck
- `npx vitest run tests/unit/schemas.test.ts tests/unit/deduplication.test.ts tests/unit/database_isolation.test.ts tests/unit/ingestion_provenance.test.ts tests/unit/classification_span_pii.test.ts` — Run current Urban Company unit tests
- `npx next build` — Production build check
- `npm run dev` — Local development server

## 7. How to Continue Implementation
1. Read `docs/handoff/PROJECT_STATUS.md` and `docs/handoff/NEXT_TASKS.md`.
2. Complete any remaining functional audit fixes, interactive UI mutations (verify/review/theme/question/insight/opportunity forms), real public source collectors, and Gemini 2.5 Flash live verification (once `GEMINI_API_KEY` is provided in `.env`).
3. Keep `READ_ONLY_PUBLIC_MODE=true` behavior intact for public showcase deployments while allowing local researcher-admin mutations when `READ_ONLY_PUBLIC_MODE` is not `"true"`.
