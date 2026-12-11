# QA Evidence Audit — Reconciliation of Previous QA Artifacts

**Audit Date:** 2026-12-10  
**Audited Artifacts:** `FINAL_QA_REPORT.md`, `ISSUE_FIX_LOG.md`, `SIMULATED_USABILITY_EVALUATION.md`, `docs/qa-evidence/MANIFEST.md`, `tests/unit/mvp_validation_fixes.test.ts`

---

## 1. Reconciliation of Previous QA Claims vs. Current Repository

| Claim in Previous `FINAL_QA_REPORT.md` | Verified Reality | Status |
|---|---|---|
| `133 / 133` Vitest tests across `23` files | Verified against `tests/unit/*.test.ts` (re-executed in Phase G) | **Verified (Re-executed)** |
| `tsc --noEmit`, `npm run lint`, `npm run build` (`29/29` routes) passed | Re-executed against current working tree in Phase G | **Verified (Re-executed)** |
| `12 / 12` post-fix simulated usability tasks completed | Confirmed clearly labeled as **AI-simulated persona evaluation**, distinct from baseline (`5/12` completed, `3/12` partial, `4/12` failed) and explicitly separated from real-user research (none conducted) | **Verified** |
| `11` QA screenshots retained in `docs/qa-evidence/` | Confirmed all `11` PNG files exist (`96 KB`–`183 KB`), match `MANIFEST.md` filenames, viewports (`1440×900`, `768×1024`, `390×844`), routes (`/`, `/companion`), and post-fix UI (`Warranty expired 2026-11-17`, inline validation, expanded issue tracker, AI abstention badge, mobile drawer) | **Verified** |
| Public beta (`urban-company-discovery-engine-beta.vercel.app`) reflects older commit `d04fa3b` | Confirmed via `vercel inspect` (`dpl_2oa2MXxkJSf51gn1t1TQzwXXdmpk`, `2026-12-07 22:58 IST`) and `git status -s` | **Verified** |

---

## 2. Issue-by-Issue Audit (`ISS-01` through `ISS-08`)

| ID | Severity | Implemented in Code? | Automated Unit Coverage | Browser Verification | Remaining Limitation |
|---|---|---|---|---|---|
| **ISS-01** | Critical | Yes (`src/services/companion/aiCompanion.ts`) | Yes (`tests/unit/mvp_validation_fixes.test.ts`) | Yes (re-verified in Phase D) | Mocked unit tests stub Prisma; live DB verified via browser E2E |
| **ISS-02** | High | Yes (`src/components/companion/CareRecoveryView.tsx`) | Partial (`parseRecoveryChecklistItem` helper only) | Yes (re-verified in Phase D) | DOM expansion tested in Chromium, not JSDOM |
| **ISS-03** | High | Yes (`src/app/companion/page.tsx`, `CareRecoveryView.tsx`) | No | Yes (re-verified in Phase D) | Optimistic lock & `role="checkbox"` verified in browser only |
| **ISS-04** | High | Yes (`MyServicesView.tsx`, `CareRecoveryView.tsx`, `WorkspaceShell.tsx`) | No | Yes (re-verified in Phase F) | `Escape` dismissal & `inert` verified in browser only |
| **ISS-05** | High | Yes (`MyServicesView.tsx`, `CareRecoveryView.tsx`) | No | Yes (re-verified in Phase D) | Inline `role="alert"` verified in browser only |
| **ISS-06** | Medium | Yes (`aiCompanion.ts`, `AICompanionView.tsx`) | Yes (`mvp_validation_fixes.test.ts` CUID check) | Yes (re-verified in Phase D) | Abstention badge verified in browser |
| **ISS-07** | Medium | Yes (`types.ts`, `HomeDashboard.tsx`, `MyServicesView.tsx`, `companion/page.tsx`) | Partial (`formatWarrantyStatusLabel` unit-tested) | Yes (re-verified in Phase D/F) | Touch target `40px` & toast clear verified in browser only |
| **ISS-08** | Medium | Yes (`MyServicesView.tsx`, `CareRecoveryView.tsx`, `WorkspaceShell.tsx`) | No | Yes (re-verified in Phase F) | `htmlFor`/`id` & `aria-hidden="true"` verified in browser only |

---

## 3. Research & Golden-Set Integrity Check

- **40-Record Human Golden-Set Validation:** Preserved intact (`docs/research/phase-5/GOLDEN_SET_40_QUEUE.csv`, `GOLDEN_SET_40_AI_PREDICTIONS.json`, `GOLDEN_SET_40_AI_PREDICTIONS.csv`). Agreement figures (`72.5%` / `75%` repeat behavior, `90.5%` experience domain, `97.5%` service category, `87.5%` friction category, `97.5%` aspect sentiment) are explicitly scoped as sample agreement metrics, not production-wide accuracy.
- **No Fabricated Human Research:** Primary interviews and external customer usability tests remain explicitly marked as not conducted.
