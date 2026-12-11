# Authoritative Source Inventory

**Audit Date:** 2026-12-10  
**Project Root:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine`  
**Verification Rule:** Every artifact listed below was checked directly on disk; missing externally referenced files are explicitly marked `NOT PRESENT IN WORKSPACE`.

---

## 1. Repository & Validation Artifacts Table

| Artifact | Location | Type | Relevant Phase | Reliability / Status | Used In Documentation |
|---|---|---|---|---|---|
| `README.md` | `README.md` | Project overview | All phases | Present, verified | `01`, `08` |
| `package.json` | `package.json` | Dependencies & scripts | Implementation | Present, verified | `03`, `08`, `09` |
| `prisma/schema.prisma` | `prisma/schema.prisma` | PostgreSQL data model (`611` lines) | Implementation | Present, verified | `03`, `08` |
| `.env.example` | `.env.example` | Env config template (no secrets) | Implementation | Present, verified | `03`, `09` |
| `DATA_RECONCILIATION.md` (Phase 0) | `docs/strategy/DATA_RECONCILIATION.md` | Funnel & DB reconciliation | Phase 0 | Present, historical checkpoint (`2026-12-05`) | `02`, `12`, `Audit` |
| `SOURCE_COVERAGE_AUDIT.md` | `docs/strategy/SOURCE_COVERAGE_AUDIT.md` | Collector & source coverage audit | Phase 0 | Present, verified | `02`, `12` |
| `DATA_RECONCILIATION.md` (Final Audit) | `docs/final-audit/DATA_RECONCILIATION.md` | Canonical DB/API metric contract | Final Audit | Present, authoritative (`2026-12-07`) | `01`, `02`, `03`, `12` |
| `AI_ADJUDICATION_REPORT.md` | `docs/research/phase-2b/AI_ADJUDICATION_REPORT.md` | `150`-record AI adjudication | Phase 2B | Present, verified (`AIReview`, not human truth) | `02`, `03`, `04` |
| `CUSTOMER_EXPERIENCE_INTELLIGENCE.md` | `docs/research/phase-2b/CUSTOMER_EXPERIENCE_INTELLIGENCE.md` | `4,572`-record synthesis | Phase 2B | Present, verified | `05`, `06`, `12` |
| `PHASE_8_RESEARCH_SYNTHESIS.md` | `docs/research/phase-8/PHASE_8_RESEARCH_SYNTHESIS.md` | Earlier `153`-record synthesis | Phase 8 | Present, historical checkpoint (`2026-12-02`) | `02`, `05`, `Audit` |
| `OPPORTUNITY_COMPARISON.md` | `docs/research/phase-8/OPPORTUNITY_COMPARISON.md` | Phase 8 `0–100` scoring (`OPP-1 = 84.0`) | Phase 8 | Present, historical checkpoint | `05`, `Audit` |
| `OPPORTUNITY_DECISION_REPORT.md` | `docs/product/OPPORTUNITY_DECISION_REPORT.md` | Final `11`-criterion `/55` rubric (`52/55`) | Phase 2B / Product | Present, authoritative | `01`, `05`, `07`, `12` |
| `PRODUCT_REQUIREMENTS_DOCUMENT.md` | `docs/product/PRODUCT_REQUIREMENTS_DOCUMENT.md` | Companion PRD & RICE backlog | Product | Present, verified (note: North Star reconciled in `10`) | `07`, `10`, `Audit` |
| `GOLDEN_SET_40_QUEUE.csv` | `docs/research/phase-5/GOLDEN_SET_40_QUEUE.csv` | `40`-record human annotation queue | Phase 5 | Present, verified (`40` records) | `04`, `12` |
| `GOLDEN_SET_40_AI_PREDICTIONS.json` | `docs/research/phase-5/GOLDEN_SET_40_AI_PREDICTIONS.json` | First-pass `AIClassification` export (`40/40`) | Phase 5 / Export | Present, verified (`90K`) | `04`, `12` |
| `GOLDEN_SET_40_AI_PREDICTIONS.csv` | `docs/research/phase-5/GOLDEN_SET_40_AI_PREDICTIONS.csv` | CSV export (`40` rows) | Phase 5 / Export | Present, verified (`60K`) | `04`, `12` |
| `PHASE_3A_EVALUATION_AND_EVIDENCE_LOG.md` | `docs/phase-3a/PHASE_3A_EVALUATION_AND_EVIDENCE_LOG.md` | Phase 3A evaluation log (+ `revision-1`) | Phase 3A | Present, verified | `04` |
| `CURATED_EVIDENCE_SET.csv` & Phase 6/7 exports | `docs/research/phase-6/exports/`, `phase-7/exports/`, `phase-8/` | Research CSV exports | Phases 6–8 | Present, verified | `02`, `05` |
| `SIMULATED_USABILITY_EVALUATION.md` | `SIMULATED_USABILITY_EVALUATION.md` | `3×4 = 12` AI-simulated persona evaluation | QA Validation | Present, verified (not real-user testing) | `09`, `12` |
| `ISSUE_FIX_LOG.md` | `ISSUE_FIX_LOG.md` | `ISS-01`–`ISS-08` defects & coverage matrix | QA Validation | Present, verified | `09`, `12` |
| `FINAL_QA_REPORT.md` | `FINAL_QA_REPORT.md` | Post-closure QA summary | QA Validation | Present, verified | `09` |
| `docs/final-validation/*` (`6` reports + `20` PNGs) | `docs/final-validation/` | Final release-candidate audit & screenshots | Release Audit | Present, verified (`2026-12-10`) | `08`, `09`, `12` |
| `tests/unit/*.test.ts` (`23` files, `133` tests) | `tests/unit/` | Vitest automated unit tests | Testing | Present, verified (`133/133` pass) | `03`, `09` |

---

## 2. Externally Referenced Artifacts Not Present in Workspace

| Referenced Artifact | Presence Check Result | Handling in Documentation |
|---|---|---|
| `GOLDEN_SET_40_ADJUDICATED.csv` | **NOT PRESENT IN WORKSPACE** | Cited only as an external reference; figures reported in `04_AI_QUALITY_EVALUATION.md` are explicitly traced to the verified project prompt record rather than fabricated. |
| `UC_GOLDEN_SET_40_VALIDATION.csv` | **NOT PRESENT IN WORKSPACE** | Marked unavailable locally; exact agreement figures preserved as sample-only metrics. |
| `UC_GOLDEN_SET_40_ASPECT_VALIDATION.csv` | **NOT PRESENT IN WORKSPACE** | Marked unavailable locally; aspect-level agreement figures preserved as sample-only metrics. |
| `URBAN_COMPANY_AI_EVIDENCE_LOG.md` | **NOT PRESENT IN WORKSPACE** | `docs/phase-3a/PHASE_3A_EVALUATION_AND_EVIDENCE_LOG.md` and `docs/final-validation/` serve as the in-repo evaluation logs. |
