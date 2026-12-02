# Next Tasks

## Immediate Priority (Complete Phase 3B-2 & Audit Follow-ups)
1. **Resolve Functional Audit Findings:**
   - Wire `ThemeEvidence`, `InsightEvidence`, and `OpportunityEvidence` persistence in `src/services/research.ts` and `/api/themes`, `/api/insights`, `/api/opportunities` (currently `createResearchTheme` and `createProductOpportunity` validate `evidenceLinks.length > 0` in input, and should also persist the join rows in `ThemeEvidence` / `OpportunityEvidence`).
   - Add `POST /api/classify` endpoint to trigger `classifySourceRecord(sourceRecordId)` from API/UI.
   - Add interactive UI controls in `src/app/page.tsx` (disabled/hidden in `READ_ONLY_PUBLIC_MODE=true`) for ingesting records, triggering classification, verifying provenance, submitting human reviews, and creating themes/questions/insights/opportunities.
2. **Legacy Baseline Cleanup:**
   - Refactor or remove legacy `src/lib/metrics.ts`, `src/lib/sourceVerification.ts`, and `tests/unit/record_audit_verification.test.ts` so `npx vitest run` (without file filters) passes 100%.
3. **Live Gemini 2.5 Flash Verification:**
   - Once `GEMINI_API_KEY` is added to `.env`, test `classifySourceRecord` against live Gemini 2.5 Flash and verify `AIInteractionLog` entries.
4. **Real Public Collectors & Track A:**
   - Implement public source collectors (Google Play, App Store RSS, Reddit) and ingest genuine, researcher-verified Urban Company feedback + 5–6 discovery interviews.
5. **Evaluation & Copilot (Phase 3B-3 / 3B-4):**
   - Build Golden Set evaluation runner (`/api/evaluation` `POST`) and read-only research Copilot.
