# Phase 0 — Blockers & Decisions Required Before Phase 1

**Date:** 2026-12-05

---

## 1. Deployment & Environment Blockers (`VERIFIED`)

1. **Vercel CLI & Project Link Missing Locally:**
   - `vercel` CLI is not installed (`vercel not found`) and `.vercel/` is absent.
   - **Decision / Action Needed:** Run `npm i -g vercel && vercel login && vercel link --project urban-company-discovery-engine` locally so preview/production deployments can be pushed to `https://urban-company-discovery-engine-beta.vercel.app/`.
2. **`PSEUDONYM_SALT` Missing in Local `.env`:**
   - Must be generated and configured in Vercel Production environment variables (without exposing `.env` or secrets).
3. **`YOUTUBE_API_KEY` Optional Adapter Key:**
   - `youtubeCollector.ts` skips execution without `YOUTUBE_API_KEY`. Confirm whether you want to provide `YOUTUBE_API_KEY` for Phase 1 or defer YouTube collection.

---

## 2. Research & Governance Decisions (`VERIFIED`)

4. **Approval to Run Local Admin Write Operations (`READ_ONLY_PUBLIC_MODE=false`):**
   - `HumanReview`, `ResearchTheme`, `ResearchInsight`, `ProductOpportunity`, `GoldenSetRecord`, and `EvaluationRun` all have **0** persisted rows because remote public mode blocks writes. Confirm whether Phase 2 should execute local human review + batch classification against Supabase `ainhpxoqbpjwtbizscek`.
5. **Gemini API Batch Budget for Scaling Classification (`4,419` Unclassified Records):**
   - Currently `153` of `4,572` eligible records (**3.35%**) are classified. Confirm target batch size (e.g., 500 or 1,000 stratified records vs. full 4,572) for Phase 2 `gemini-3.5-flash-lite` runs.
6. **External Usability Testing Participants (`3` Genuine Users):**
   - `0` real external users have tested `/companion` yet. Confirm timing/recruitment for the 3 moderated sessions (`docs/mvp/USABILITY_TEST_PLAN.md`).
