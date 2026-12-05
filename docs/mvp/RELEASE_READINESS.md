# Release & Deployment Readiness — Home Care & Recovery Companion MVP

## 1. Production Environment Variable Checklist
Never commit `.env` or print secrets in logs:
- `DATABASE_URL`: Supabase pooled connection string (`ainhpxoqbpjwtbizscek`, port `6543` with `pgbouncer=true`)
- `DIRECT_URL`: Supabase direct/session pooler connection string (port `5432`, used for Prisma schema push/migrations)
- `UC_APPROVED_SUPABASE_PROJECT_REF`: `ainhpxoqbpjwtbizscek`
- `ALLOW_REMOTE_DATABASE`: `"true"`
- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser)
- `GEMINI_MODEL`: `"gemini-3.5-flash-lite"` (default)
- `READ_ONLY_PUBLIC_MODE`: `"true"` on public Discovery Engine deployments (note: `/companion` consumer routes operate independently with household-scoped session cookies)

## 2. Database & Migration Instructions
1. Validate schema: `npx prisma validate`
2. Generate client: `npx prisma generate`
3. Apply additive schema safely: `DATABASE_URL="$DIRECT_URL" npx prisma db push --skip-generate`
4. Never run `--force-reset` or destructive SQL (`DROP`/`TRUNCATE`); all 19 empirical research tables (`5,105` `SourceRecord`s) share this isolated Supabase database.

## 3. Secure Cookie & Runtime Controls
- `uc_companion_session` cookie sets `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `secure: true` in `NODE_ENV === "production"`, and `maxAge: 2592000` (30 days).
- Server-side `HouseholdProfile` stores `sessionTokenHash` (`SHA-256`), `sessionExpiresAt`, and `revokedAt`.
- Mutating endpoints verify same-origin `Origin`/`Referer`, enforce a 32 KB JSON limit, validate `http://`/`https://` URLs, and rate-limit `/api/companion/ask` (10 req / 60s per household).

## 4. Health Check & Demo Setup
- **Health Check**: `GET /api/health` uses `checkDatabaseHealthWithRetry()` (up to 3 attempts with bounded exponential backoff `150ms` / `300ms` for transient pooler cold-starts) and returns `{ status: "ok", database: "connected", attempts, readOnlyPublicMode, timestamp }`, or `500` on genuine persistent failures.
- **Checklist Lifecycle**: Deleting a `ServiceMemoryRecord` runs a Prisma `$transaction` that deletes auto-generated (`SOURCED_GUIDANCE` / `AI_SUGGESTION`) checklist items linked to that record while detaching and preserving independent `CUSTOMER_ENTERED` notes and `NextNeedPlan` entries.
- **Demo Setup**: On `/companion`, click **"Load Demo Household (Synthetic Data)"** (`POST /api/companion/profile` with `{ mode: "demo" }`). It provisions an isolated `isDemo: true`, `eventOrigin: "DEMO"` household with synthetic records and zero access to private households.

## 5. Deployment Plan & Validation Status (Phase 12)
- **Existing Discovery Engine Protection**: Do NOT overwrite the existing Discovery Engine production deployment without explicit user approval.
- **Recommended Target**: Deploy as a preview/staging branch pointing to Supabase `ainhpxoqbpjwtbizscek` before promoting to production.
- **Current Status**: `npx prisma validate`, `npx tsc --noEmit`, `npx vitest run` (**95/95** tests across **13** files), and `npx next build` pass locally; **live Vercel preview deployment and 3-user usability testing are pending human action**.
