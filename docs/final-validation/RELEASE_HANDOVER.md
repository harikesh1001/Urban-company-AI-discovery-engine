# Release Handover — Urban Company Discovery Engine & Home Care Companion

**Handover Date:** 2026-12-12  
**Repository:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine`  
**Branch:** `checkpoint/claude-handoff-20261202`  
**Code Release Commit:** `b1a90099d05fdbdf50c303d235388b9640563293` (`b1a9009`, `origin/checkpoint/claude-handoff-20261202`)  

---

## 1. Live Production Deployment Status

- **Production Alias:** `https://urban-company-discovery-engine-beta.vercel.app`
- **Production Deployment URL:** `https://urban-company-discovery-engine-jlnl6het3.vercel.app`
- **Vercel Deployment ID:** `dpl_9yWbeURLBSThGPbciq72UvjrEKEZ` (`target: production`, `status: Ready`)
- **Deployed Code Commit:** `b1a9009` (includes QA closure fixes `ISS-01`–`ISS-08`, fail-safe `isReadOnlyPublicMode()` production guard in `src/lib/api-guard.ts`, `134/134` unit tests, `docs/qa-evidence/*`, `docs/final-validation/*`, and `docs/final-submission/*`)
- **Production API Verification (Live):**
  - `GET /api/health` → `{"status":"ok","database":"connected","attempts":1,"readOnlyPublicMode":true}`
  - `POST /api/themes` → `HTTP 403` `{"error":"Write operations are disabled in READ_ONLY_PUBLIC_MODE.","code":"READ_ONLY_PUBLIC_MODE"}`
- **Live Browser Verification (`https://urban-company-discovery-engine-beta.vercel.app`):**
  - `/` (1440×900 & 390×844): Loaded cleanly (`HTTP 200`), displaying `4,572` Eligible Customer Records, `100%` Classification Coverage, `8,489` Evidence Spans, and `Read-Only Public Mode` indicator; mobile navigation drawer closes cleanly on `Escape`.
  - `/companion`: Verified `Split AC Foam-Jet Service (Master Bedroom)` displays `Warranty expired 2026-11-17`, expanded issue card (`aria-expanded="true"`) shows 5 recovery stages + local tracker disclaimer, checklist optimistic toggle works, `Add Care Reminder` inline validation (`[role="alert"]`) triggers on whitespace-only input, AI Companion returns grounded AC answer with zero raw CUIDs (`From your service history`), and missing-appliance query returns honest abstention (`Information not saved`).
  - Console errors: `0`; HTTP 4xx/5xx network failures during page flows: `0`.

---

## 2. Prior Local Pre-Release QA Baseline (2026-12-10, Pre-Deployment)

- Local technical gates on `b1a9009`: `npx tsc --noEmit` (0 errors), `npx vitest run` (`134/134` passed across 23 files), `npm run lint` (0 warnings/errors), `npm run build` (`29/29` routes).
- Local browser QA baseline: `10/10` Discovery modules, `4/4` Companion scenarios, `6/6` viewports, `0` console/HTTP 4xx/5xx errors.

---

## 3. Environment & Reproduction Commands

- **Required Environment Variables (`.env.example`):** `DATABASE_URL` (PostgreSQL/Supabase), `GEMINI_API_KEY` (optional; deterministic fallback works without it), `NODE_ENV`, `READ_ONLY_PUBLIC_MODE` (defaults fail-safe to `true` when `VERCEL === "1"` or `NODE_ENV === "production"` unless explicitly set to `"false"`).
- **Verification Commands:**
  ```bash
  npx tsc --noEmit
  npx vitest run
  npm run lint
  npm run build
  npm run start
  ```

---

## 4. Freeze & Release Readiness

**RELEASED & VERIFIED ON PRODUCTION.** All local technical gates (`134/134` tests, `0` lint/type/build errors) and live production checks on `https://urban-company-discovery-engine-beta.vercel.app` passed.
