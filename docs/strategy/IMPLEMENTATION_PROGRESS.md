# Implementation Progress — Urban Company Discovery Engine

**Last Updated:** 2026-12-05  
**Branch:** `checkpoint/claude-handoff-20261202`  
**Repository:** `https://github.com/harikesh1001/Urban-company-AI-discovery-engine`

---

## Phase 1 — Data Collection & Classification Upgrade (Completed)

### 1. Changed & Added Files
- **Collection & Ingestion:**
  - `src/services/ingestion.ts`: Persists `platformMetadataJson` (`country`, `language`, `rating`, `city`, `reviewDate`, `contextNote`, and platform fields) on every `SourceOccurrence`.
  - `src/services/collectors/appStoreCollector.ts` & `src/services/collectors/googlePlayCollector.ts`: Emit `country`, `language`, `rating`, `appId`, `sortBy`/`sort`, `appVersion`, `thumbsUp`, and `reviewId`.
  - `src/services/collectors/multiMarketCollector.ts`: Configurable multi-market storefront collector (`in`, `ae`, `sg`) with `previewOnly` mode and cross-market deduplication.
  - `src/services/collectors/redditCollector.ts`: Official Reddit OAuth collector (`r/india`, `r/bangalore`, `r/delhi`, `r/mumbai`) with rate limiting, date/relevance filters, and graceful `SKIPPED_MISSING_CREDENTIALS` fallback.
  - `src/services/collectors/youtubeCollector.ts`: Official YouTube Data API v3 `commentThreads.list` collector with graceful `SKIPPED_MISSING_API_KEY` fallback.
  - `src/app/api/collect/route.ts`: Safe preview & admin-guarded collection API.
- **Classification & Analytics:**
  - `src/services/classification.ts`: Added `CURRENT_CLASSIFICATION_VERSION`, `selectUnclassifiedEligibleRecords()`, and resumable/idempotent `runClassificationBatch()` with usage estimation.
  - `src/app/api/classify/batch/route.ts`: Dry-run preview (`GET`) and admin-guarded batch execution (`POST`).
  - `src/services/analytics.ts`: Added `classificationCoveragePct`, `unclassifiedEligibleRecords`, `duplicateRatePct`, `collectionSuccessRatePct`, `humanReviewCoveragePct`, `storefrontCounts`, and `metadataCompleteness`.
- **UI & Tests:**
  - `src/components/discovery/EvidenceCollectionSection.tsx`: Added collection success rate, metadata completeness, API adapter readiness, and source filter on run history.
  - `src/components/discovery/ClassificationReviewSection.tsx`: Added corpus classification coverage progress bar (`classified / eligible`) and unclassified count.
  - `tests/unit/phase1_collection_classification.test.ts`: Added 4 unit tests covering metadata persistence, cross-market deduplication, collector credential skipping, batch idempotency, review status transitions, and `READ_ONLY_PUBLIC_MODE`.

### 2. Verified 100-Record Pilot Classification Output
- **Before Pilot:** `153 / 4,572` eligible active records (**3.35%**).
- **Pilot Execution (`batchSize: 100`):**
  - `processedCount`: **100** (`0` failed, `0` skipped)
  - `aiCandidateCount`: **91** (`gemini-3.5-flash-lite`)
  - `fallbackCount`: **9** (`DETERMINISTIC_FALLBACK` -> `REQUIRES_HUMAN_REVIEW`)
  - `totalSpansExtracted`: **250** new validated `EvidenceSpan`s
  - `avgLatencyMs`: **3,523 ms**
- **After Pilot:** `253 / 4,572` eligible active records (**5.53%**), leaving **4,319** unclassified eligible records (~**216 minutes** estimated at 20 RPM).

### 3. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **100 / 100 tests passed** across **14 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**27 / 27** routes built cleanly)

---

## Phase 2B — Full-Corpus Resumable Tooling, Journey Intelligence & Research Synthesis (Completed)

### 1. Changed & Added Files
- `scripts/classify_corpus.ts`: Resumable CLI runner (`--batch-size`, `--max-batches`, `--dry-run`) for controlled full-corpus classification at `20 RPM` without losing progress if interrupted.
- `src/services/journeyIntelligence.ts` & `src/app/api/journey/route.ts`: Real DB-backed Customer Journey Intelligence aggregating unique classified `SourceRecord`s across journey stages (never double-counting occurrences), with sentiment, top frictions, repeat signals, and verbatim `EvidenceSpan`s.
- `src/components/discovery/CustomerJourneySection.tsx`, `WorkspaceShell.tsx`, & `src/app/page.tsx`: Added **Customer Journey** section to the Research Pipeline sidebar.
- `tests/unit/phase2b_intelligence_evaluation.test.ts`: Added 3 unit tests covering unique-record journey counting, `READ_ONLY_PUBLIC_MODE` protection on themes/opportunities, and multi-class evaluation metrics.

### 2. Verified Corpus & Batch State (Phase 2B)
- **Total Eligible Active Records:** `4,572` (`5,105` unique `SourceRecord`s)
- **Classified Records:** `403 / 4,572` (**8.81%**) — `303` prior + `100` Phase 2B resumable batch (`95` `AI_CANDIDATE`, `5` `DETERMINISTIC_FALLBACK`, `0` failed, `0` skipped)
- **Validated `EvidenceSpan`s:** `1,038` (`776` prior + `262` in Phase 2B batch)
- **Phase 2B Token Consumption:** `76,917` prompt tokens + `34,131` output tokens (`avgLatencyMs: 3,474 ms`)
- **Monetary API Cost:** `NOT AVAILABLE` (pricing depends on Google AI Studio / Vertex billing tier; not stored in `.env`)
- **Remaining Unclassified:** `4,169` eligible records (~`209` minutes at `20 RPM` using `npx tsx scripts/classify_corpus.ts --batch-size 200 --max-batches 21`)
- **Human Review / Golden Set / Themes / Opportunities:** `0` `HumanReview`, `0` `GoldenSetRecord`, `0` `EvaluationRun`, `0` persisted `ResearchTheme`, `0` persisted `ProductOpportunity` (no rows fabricated).

### 3. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **105 / 105 tests passed** across **16 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**28 / 28** routes built cleanly)

### 4. Blockers & Credentials Notes (No Secrets Exposed)
- `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` and `YOUTUBE_API_KEY` are not configured in `.env`; those collectors gracefully skip without fabricating data.
- `vercel` CLI is not installed/linked locally; production deployment requires `vercel login && vercel link`.
- `READ_ONLY_PUBLIC_MODE` remains enabled for public deployments; human review and batch classification writes require authorized admin execution.

---

## Phase 2A — Classification Scale-Up & Quality Validation (Completed)

### 1. Changed & Added Files
- `src/services/classification.ts`: Added `usageMetadata` (`promptTokens`, `outputTokens`) extraction and aggregation in `runClassificationBatch()`.
- `src/services/evaluation.ts`: Added `perClassMetrics` (`precision`, `recall`, `f1`, `support`) and `overallAccuracy` (suppressed when `n < 5`).
- `src/components/discovery/EvaluationQualitySection.tsx` & `src/app/page.tsx`: Added authorized Human Golden Set annotation form, `Run Golden Set Evaluation` trigger, `Fallback Rate`, `Golden Set Size`, and `Unclassified Remaining` metrics.
- `tests/unit/phase2a_quality_evaluation.test.ts`: Added 2 unit tests verifying `n < 5` metric suppression and per-class Precision/Recall/F1 + Confusion Matrix calculations.
- `docs/strategy/PHASE_2A_QUALITY_AUDIT.md`: Full 253-record audit + 50-record controlled batch token/cost estimate.

### 2. Verified Corpus & Batch State
- **Total Eligible Active Records:** `4,572` (`5,105` unique `SourceRecord`s)
- **Classified Records:** `303 / 4,572` (**6.63%**) — `253` prior + `50` controlled batch (`49` `AI_CANDIDATE`, `1` `DETERMINISTIC_FALLBACK`, `0` failed)
- **Validated `EvidenceSpan`s:** `776` (`633` prior + `143` in controlled batch; `100%` span grounding)
- **Observed Batch Token Usage:** `39,027` prompt tokens + `18,156` output tokens (`avgLatencyMs: 3,683 ms`)
- **Remaining Unclassified:** `4,269` eligible records (~`214` minutes at `20 RPM`; ~`3.40M` input + `1.58M` output tokens estimated)
- **Human Review / Golden Set:** `0` `HumanReview` rows, `0` `GoldenSetRecord` rows (`EvaluationRun = 0`).

### 3. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **102 / 102 tests passed** across **15 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**27 / 27** routes built cleanly)

---

## Phase 2B — Full-Corpus Resumable Tooling, Journey Intelligence & Research Synthesis (Completed)

### 1. Changed & Added Files
- `scripts/classify_corpus.ts`: Resumable CLI runner (`--batch-size`, `--max-batches`, `--dry-run`) for controlled full-corpus classification at `20 RPM` without losing progress if interrupted.
- `src/services/journeyIntelligence.ts` & `src/app/api/journey/route.ts`: Real DB-backed Customer Journey Intelligence aggregating unique classified `SourceRecord`s across journey stages (never double-counting occurrences), with sentiment, top frictions, repeat signals, and verbatim `EvidenceSpan`s.
- `src/components/discovery/CustomerJourneySection.tsx`, `WorkspaceShell.tsx`, & `src/app/page.tsx`: Added **Customer Journey** section to the Research Pipeline sidebar.
- `tests/unit/phase2b_intelligence_evaluation.test.ts`: Added 3 unit tests covering unique-record journey counting, `READ_ONLY_PUBLIC_MODE` protection on themes/opportunities, and multi-class evaluation metrics.

### 2. Verified Corpus & Batch State (Phase 2B)
- **Total Eligible Active Records:** `4,572` (`5,105` unique `SourceRecord`s)
- **Classified Records:** `403 / 4,572` (**8.81%**) — `303` prior + `100` Phase 2B resumable batch (`95` `AI_CANDIDATE`, `5` `DETERMINISTIC_FALLBACK`, `0` failed, `0` skipped)
- **Validated `EvidenceSpan`s:** `1,038` (`776` prior + `262` in Phase 2B batch)
- **Phase 2B Token Consumption:** `76,917` prompt tokens + `34,131` output tokens (`avgLatencyMs: 3,474 ms`)
- **Monetary API Cost:** `NOT AVAILABLE` (pricing depends on Google AI Studio / Vertex billing tier; not stored in `.env`)
- **Remaining Unclassified:** `4,169` eligible records (~`209` minutes at `20 RPM` using `npx tsx scripts/classify_corpus.ts --batch-size 200 --max-batches 21`)
- **Human Review / Golden Set / Themes / Opportunities:** `0` `HumanReview`, `0` `GoldenSetRecord`, `0` `EvaluationRun`, `0` persisted `ResearchTheme`, `0` persisted `ProductOpportunity` (no rows fabricated).

### 3. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **105 / 105 tests passed** across **16 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**28 / 28** routes built cleanly)
