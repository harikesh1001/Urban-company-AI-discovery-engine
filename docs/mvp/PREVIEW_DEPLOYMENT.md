# Preview Deployment Preparation — Phase 11

## 1. Existing Deployment Inspection
Inspected `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`:
- `next.config.mjs` is configured (`reactStrictMode: true`) with existing Discovery Engine redirects and output tracing.
- **No `.vercel/` directory**, **no `vercel` CLI**, and **no git remote** are currently configured on this workspace (`checkpoint/claude-handoff-20261202`).
- Because external cloud deployment requires Vercel authentication/project linking and user authorization, **no external production or preview URL was created or overwritten**.

## 2. Exact Setup Steps for a Separate Preview Deployment
1. Add a Git remote (e.g. GitHub repository) and push the current branch (`checkpoint/claude-handoff-20261202` or a dedicated `companion-mvp-preview` branch).
2. Install/authenticate Vercel CLI (`npm i -g vercel && vercel login`) and link to a new or preview-only project (`vercel link`) — **do not** link or overwrite an existing production project without explicit approval.
3. Configure server-side environment variables in Vercel **Preview** scope:
   - `DATABASE_URL` (Supabase pooled URL for project ref `ainhpxoqbpjwtbizscek`)
   - `DIRECT_URL` (Supabase direct/session pooler URL for project ref `ainhpxoqbpjwtbizscek`)
   - `UC_APPROVED_SUPABASE_PROJECT_REF="ainhpxoqbpjwtbizscek"`
   - `ALLOW_REMOTE_DATABASE="true"`
   - `GEMINI_API_KEY` (server-side only; never prefixed with `NEXT_PUBLIC_`)
   - `GEMINI_MODEL="gemini-3.5-flash-lite"`
4. Deploy preview only (`vercel` without `--prod`), then verify:
   - `GET https://<preview-url>/api/health` returns `200 OK`
   - `https://<preview-url>/companion` sets `uc_companion_session` with `Secure`, `HttpOnly`, and `SameSite=Lax` under HTTPS.

## 3. Verification Performed Locally
- Confirmed Supabase target ref is `ainhpxoqbpjwtbizscek` (with all 19 empirical research tables intact: `5,105` `SourceRecord`s, `8,674` `SourceOccurrence`s, `153` `AIClassification`s).
- Confirmed `GEMINI_API_KEY` is read strictly server-side in `src/services/companion/aiCompanion.ts` and `src/services/classification.ts`.
- Confirmed `src/services/companion/auth.ts` sets `secure: process.env.NODE_ENV === "production"`, `httpOnly: true`, `sameSite: "lax"`.
