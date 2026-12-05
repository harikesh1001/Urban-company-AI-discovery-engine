# Phase 0 — Complete Codebase & Baseline Audit

**Date:** 2026-12-05  
**Scope:** Read-only audit of `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine` and Supabase PostgreSQL (`ainhpxoqbpjwtbizscek`).  
**Epistemic Labels:** Every statement is tagged `VERIFIED`, `INFERRED`, `ASSUMPTION`, or `NOT AVAILABLE`.

---

## 1. Architecture & Route Inventory (`VERIFIED`)

- **Framework:** Next.js 15.5.29 (App Router), TypeScript 5.7.3, Prisma 6.19.3, Tailwind CSS, Zod, `@google/genai`, `google-play-scraper`, Vitest 3.0.7. (`VERIFIED`)
- **Pages:**
  - `/` (`src/app/page.tsx`): Redesigned 12-section Discovery Engine workspace (`WorkspaceShell` + modular `src/components/discovery/*` components). (`VERIFIED`)
  - `/companion` (`src/app/companion/page.tsx`): Mobile-first Urban Company-style Home Care & Recovery Companion prototype. (`VERIFIED`)
- **API Routes (22 endpoints):**
  - Research & Discovery: `/api/health`, `/api/analytics`, `/api/audit/qc`, `/api/records`, `/api/records/[id]/verify`, `/api/classify`, `/api/classifications/[id]/review`, `/api/classifications/bulk-review`, `/api/themes`, `/api/themes/suggest`, `/api/questions`, `/api/insights`, `/api/opportunities`, `/api/experiments`, `/api/evaluation`, `/api/copilot`. (`VERIFIED`)
  - Companion MVP: `/api/companion/profile`, `/api/companion/services`, `/api/companion/checklists`, `/api/companion/planner`, `/api/companion/ask`, `/api/companion/analytics`. (`VERIFIED`)
- **Database Schema (`prisma/schema.prisma`):** 26 models (19 core research models + 1 `ResearchExperiment` + 6 Companion MVP models). (`VERIFIED`)
- **Verification Gates (`VERIFIED`):** `npx prisma validate`, `npx tsc --noEmit`, `npx vitest run` (96/96 tests across 13 files), `npm run lint`, and `npm run build` (25/25 routes) all pass.

---

## 2. Feature Implementation Status Matrix

| Feature Area | Implementation Status | Evidence / Notes | Label |
| :--- | :--- | :--- | :--- |
| **Database & Isolation Guard (`src/lib/db.ts`)** | Implemented & working | Enforces `UC_APPROVED_SUPABASE_PROJECT_REF` (`ainhpxoqbpjwtbizscek`), bounded cold-start retry (`checkDatabaseHealthWithRetry`). | `VERIFIED` |
| **Evidence Ingestion & Deduplication (`ingestion.ts`, `deduplication.ts`)** | Implemented & working | Salted SHA-256 deduplication, PII scrubbing, `SourceOccurrence` linking across 5,105 `SourceRecord`s / 8,674 occurrences. | `VERIFIED` |
| **Google Play & Apple App Store Collectors** | Implemented & working (batch/CLI) | `googlePlayCollector.ts` (`google-play-scraper`) and `appStoreCollector.ts` (iTunes RSS JSON) wrote 71 empirical runs. Not exposed as interactive UI triggers. | `VERIFIED` |
| **YouTube Collector (`youtubeCollector.ts`)** | Partially implemented / stubbed | Returns `SKIPPED_MISSING_API_KEY` when `YOUTUBE_API_KEY` is absent; returns `rawFetched: 0` even when present (no fetch loop implemented). | `VERIFIED` |
| **Reddit Collector** | Missing (manual/scripted only) | `REDDIT` source has 4 manually logged occurrences (`accessMethod: MANUAL_RESEARCH_LOG`); no automated Reddit collector exists. | `VERIFIED` |
| **AI Classification (`classification.ts`, `/api/classify`)** | Implemented & working | 153 `AIClassification` rows & 383 `EvidenceSpan`s persisted using `gemini-3.5-flash-lite` + deterministic fallback. | `VERIFIED` |
| **Human Review Queue (`ClassificationReviewSection.tsx`, `/api/classifications/*`)** | Implemented & recently fixed; 0 persisted reviews | Status filter bug (`PENDING_REVIEW`/`REQUIRES_HUMAN_REVIEW`) fixed in UI; 153 items visible. `HumanReview` table has 0 rows (`READ_ONLY_PUBLIC_MODE` blocks remote public writes). | `VERIFIED` |
| **Themes, Insights, Opportunities, Experiments** | Implemented UI & APIs; 0 persisted DB rows | Tables `ResearchTheme`, `ResearchInsight`, `ProductOpportunity`, `ResearchExperiment` all have 0 rows. Candidate clustering (`/api/themes/suggest`) works over the 153 classified records. | `VERIFIED` |
| **Golden Set & Evaluation (`/api/evaluation`, `evaluation.ts`)** | Implemented code; 0 persisted rows | `GoldenSetRecord` = 0, `EvaluationRun` = 0. Accuracy / Macro-F1 / Kappa are `NOT AVAILABLE` until human annotations exist. | `VERIFIED` |
| **Research Copilot (`/api/copilot`, `copilot.ts`)** | Implemented & working | Read-only grounded retrieval over persisted records/spans. | `VERIFIED` |
| **Home Care Companion (`/companion`)** | Implemented & verified locally | Mobile-first prototype with session cookie isolation, 20 `HouseholdProfile`s (demo/test), 43 `ServiceMemoryRecord`s, 88 `CareChecklistItem`s. | `VERIFIED` |
| **Vercel Production / Preview Deployment** | Not verified in this CLI | No `.vercel/` link or `vercel` CLI installed locally; `https://urban-company-discovery-engine-beta.vercel.app/` requires Vercel CLI login or Git push to deploy latest changes. | `VERIFIED` |

---

## 3. Environment & Security Posture (`VERIFIED`)

- Required server-side variables in `.env`: `DATABASE_URL`, `DIRECT_URL`, `UC_APPROVED_SUPABASE_PROJECT_REF`, `ALLOW_REMOTE_DATABASE`, `GEMINI_API_KEY`, `NODE_ENV`. Values were never read or printed. (`VERIFIED`)
- `PSEUDONYM_SALT` is not present in local `.env` (must be configured in Vercel Production). (`VERIFIED`)
- All write endpoints on the Discovery Engine (`/api/records`, `/api/classify`, `/api/classifications/*/review`, `/api/themes`, `/api/opportunities`, `/api/experiments`, `/api/evaluation`) are protected by `blockIfReadOnlyPublicMode()`. (`VERIFIED`)
