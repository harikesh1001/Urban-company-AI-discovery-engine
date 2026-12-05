# Deployment Guide — Urban Company Discovery Engine & Home Care Companion MVP

## 1. Environment Variables
Configure `.env` (never commit secrets):
- `DATABASE_URL`: Supabase pooled connection string (`ainhpxoqbpjwtbizscek`, port `6543` with `pgbouncer=true`, or `DIRECT_URL` port `5432` for CLI pushes)
- `DIRECT_URL`: Supabase direct/session pooler connection string (port `5432`)
- `UC_APPROVED_SUPABASE_PROJECT_REF`: `ainhpxoqbpjwtbizscek`
- `ALLOW_REMOTE_DATABASE`: `"true"`
- `GEMINI_API_KEY`: Server-side Gemini API key (optional; deterministic fallback activates automatically if unset)
- `GEMINI_MODEL`: `"gemini-3.5-flash-lite"` (default)

## 2. Database Schema Sync (Non-Destructive)
```bash
npx prisma validate
npx prisma generate
DATABASE_URL="$DIRECT_URL" npx prisma db push --skip-generate
```
Never run `prisma db push --force-reset` or destructive SQL; all 19 empirical research tables (`5,105` `SourceRecord`s) live in the same database.

## 3. Build, Test & Run
```bash
npx tsc --noEmit
npx vitest run
npx next build
npm run start
```
- Discovery Engine Dashboard: `http://localhost:3002/`
- Home Care & Recovery Companion MVP: `http://localhost:3002/companion`
