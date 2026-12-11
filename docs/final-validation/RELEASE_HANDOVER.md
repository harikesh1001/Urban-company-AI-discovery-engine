# Release Handover — Urban Company Discovery Engine & Home Care Companion

**Handover Date:** 2026-12-10  
**Repository:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine`  
**Branch:** `checkpoint/claude-handoff-20261202`  
**Current Committed HEAD:** `d04fa3b` (`origin/checkpoint/claude-handoff-20261202`)  
**Working-Tree Status:** Dirty (contains verified QA closure fixes `ISS-01`–`ISS-08`, regression tests, `GOLDEN_SET_40_AI_PREDICTIONS.*`, and `docs/final-validation/` reports/evidence awaiting final commit).

---

## 1. Deployment Status

- **Existing Public Beta / Production URL:** `https://urban-company-discovery-engine-beta.vercel.app` (aliased to `https://urban-company-discovery-engine-1mtc8qbi3.vercel.app`, `Ready`, `HTTP 200` on `/` and `/companion`).
- **Deployed Commit:** `d04fa3b` (does **not** yet include uncommitted local fixes `ISS-01`–`ISS-08`).
- **Promotion Requirements:**
  1. Commit and push the verified working-tree changes (`ISS-01`–`ISS-08`, `tests/unit/mvp_validation_fixes.test.ts`, and `docs/final-validation/`) to `checkpoint/claude-handoff-20261202`.
  2. Deploy a Vercel preview first and verify `/`, `/companion`, and `ISS-01`–`ISS-08` on the preview URL.
  3. Only with explicit authorization, alias/promote the verified preview to `https://urban-company-discovery-engine-beta.vercel.app`.

---

## 2. Environment & Reproduction Commands

- **Required Environment Variables (`.env.example`):** `DATABASE_URL` (PostgreSQL/Supabase), `GEMINI_API_KEY` (optional; deterministic fallback works without it), `NODE_ENV`.
- **Verification Commands:**
  ```bash
  npx tsc --noEmit
  npx vitest run
  npm run lint
  npm run build
  npm run start
  ```

---

## 3. Freeze Readiness

**READY TO FREEZE MVP WITH DOCUMENTED LIMITATIONS.** All local technical gates (`133/133` tests, `0` lint/type/build errors) and live browser checks (`10/10` Discovery modules, `4/4` Companion scenarios, `6/6` viewports, `0` console/HTTP 4xx/5xx errors) passed.
