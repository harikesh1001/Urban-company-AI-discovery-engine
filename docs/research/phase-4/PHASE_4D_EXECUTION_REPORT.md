# Phase 4D Execution Report — Evidence Audit, DB Recovery & Interview Readiness

**Date:** 2026-12-02
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`

## 1. Record-by-Record Audit (`PHASE_4D_RECORD_AUDIT.csv`)
Audited all 15 `VERIFIED_PUBLIC` UC records (`EV-001` through `EV-015`):
- **Core Service Experience (`core_cohort_relevant: true`):** **8** (`EV-001`–`004` Reddit; `EV-007`, `EV-010`, `EV-011`, `EV-012` App Store)
- **App / Chatbot / Policy / Wallet Experience (`APP_EXPERIENCE`, `core_cohort_relevant: false`):** **4** (`EV-005`, `EV-006`, `EV-008`, `EV-013`)
- **Product After-Sales Only (`core_cohort_relevant: false`):** **1** (`EV-009`)
- **InstaHelp-Only (`is_instahelp_only: true`, `core_cohort_relevant: false`):** **2** (`EV-014`, `EV-015`)
- **Explicit Repeat / Switching Signals:**
  - Repeat behavior explicitly reported: `EV-002`, `EV-003`, `EV-004`
  - Switching / local alternative comparison reported: `EV-002` (chose UC over local ₹50k quote), `EV-004` (prefers UC over local parlors), `EV-012` (compares deep cleaning unfavorably to 2 local maids)

## 2. Database Recovery & Ingestion Outcome
- **Diagnosis:** `DATABASE_URL` (port `6543` transaction pooler) timed out (`Can't reach database server at aws-0-ap-southeast-2.pooler.supabase.com:6543`), whereas `DIRECT_URL` (port `5432` session pooler) connected cleanly (`PostgreSQL 17.12`).
- **Persisted Counts (via `ingestFeedbackBatch` using `DIRECT_URL` in-process, `.env` untouched):**
  - `SourceRecord`: **15** (`13` active core/app records + `2` InstaHelp records marked `isExcludedFromAnalysis: true`)
  - `SourceOccurrence`: **15**
  - `SYNTHETIC_TEST_FIXTURE`: **0**

## 3. Three Competing Problem Hypotheses (No Winner Selected Yet)
1. **H1 — Service Execution & Continuity Uncertainty** (`EV-001`, `EV-012` vs `EV-002`, `EV-004`)
2. **H2 — Post-Service Recovery & Policy/Support Trust Break** (`EV-005`, `EV-006`, `EV-008`, `EV-013` vs `EV-002`)
3. **H3 — Category-Bound Mental Model & Household Coordination** (`EV-010`, `EV-011` vs `EV-003`, `EV-004`)

## 4. Interview Readiness & Next Milestone
- Ready-to-send personal WhatsApp message, referral message, completed-vs-cancelled-vs-attempt screener, and neutral timeline guide updated in [INTERVIEW_RECRUITMENT_PACK.md](file:///Users/harikesh/Downloads/grad%201/urban-company-discovery-engine/docs/research/phase-4/INTERVIEW_RECRUITMENT_PACK.md).
- **Next Milestone:** Conduct 5–6 genuine `>= 90`-day customer interviews (`INTERVIEW_TRACKER.csv`) and classify/review the 15 ingested `SourceRecord`s.
