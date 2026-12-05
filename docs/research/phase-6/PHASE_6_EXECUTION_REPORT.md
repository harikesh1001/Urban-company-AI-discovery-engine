# Phase 6 Execution Report

**Date:** 2026-12-02
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine/`

## Summary of Measured Outcomes
- **Raw Occurrences Persisted:** **4,211** (`GOOGLE_PLAY`: 2,502; `APP_STORE`: 1,705; `REDDIT`: 4; `SYNTHETIC_HARNESS`: 0).
- **Unique `SourceRecord`s:** **3,908** (`379` excluded: `226` InstaHelp + `153` short/incomplete; **`3,529` eligible active**).
- **Multi-Stage Screening (`screenMultiStage`):** `3,577` broadly relevant; `1,394` completed service; `783` support/refund; `456` booking/cancellation; `186` explicit repeat; `110` explicit switching; `28` explicit non-return; `3,584` unknown subsequent behavior.
- **Stage 2 Gemini Classified:** **73** (`72` `AI_CANDIDATE` via `gemini-3.5-flash-lite`, `1` `DETERMINISTIC_FALLBACK`).
- **CSV Exports:** Generated all 5 exports under `docs/research/phase-6/exports/`.
- **Validation:** `prisma validate`, `tsc --noEmit`, `vitest run`, and `next build` verified cleanly.
