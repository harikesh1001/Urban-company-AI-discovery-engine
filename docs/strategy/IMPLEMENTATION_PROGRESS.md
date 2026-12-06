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

---

## Phase 2B — Classification Pipeline Performance Optimization & 100-Record Benchmark (Verified)

### 1. Bottleneck Audit & Optimizations Implemented
1. **Sequential Loop & Hardcoded 20 RPM Throttle (`src/services/classification.ts`, `scripts/classify_corpus.ts`):**
   - Replaced sequential single-record iteration with a configurable **worker-pool (`concurrency = 3` default)** guarded by an `inFlightIds` deduplication set and a mutex-serialized sliding-window `enforceRateLimit(maxRpm)` (`DEFAULT_MAX_RPM = 60`, configurable via `CLASSIFY_MAX_RPM` or `--max-rpm`).
   - Added bounded 3-attempt exponential backoff with jitter (`500 * 2^(attempt-1) + jitter(0..300ms)`) for transient / `429` rate-limit errors, tracking `retryCount` and `rateLimitErrors`.
2. **N+1 Database Writes (`src/services/classification.ts`):**
   - Passed `prefetchedSanitizedContent` from batch selection to skip redundant `sourceRecord.findUniqueOrThrow` queries.
   - Wrapped `aIClassification`, `evidenceSpan.createMany` (with fallback to `create` for legacy mocks), and `aIInteractionLog.create` into a single `prisma.$transaction`, reducing Supabase round-trips per record from ~5–8 to 1 transaction.
3. **Batching Evaluation (Gemini Async Batch API vs. Multi-Record Prompting):**
   - Multi-record prompt batching was intentionally **not** used because combining records into one prompt alters prompt/output structure and breaks single-record span offset grounding.
   - Gemini Async Batch API (`ai.batches`) has a 24h asynchronous SLA and is only recommended as an optional alternative if synchronous RPM limits prevent high AI coverage.

### 2. Controlled 100-Record Benchmark Comparison (`--concurrency 3 --max-rpm 60`)

| Metric | Previous Baseline (`20 RPM`, sequential) | Optimized (`--concurrency 3 --max-rpm 60`) |
| --- | --- | --- |
| **Records Processed** | `100` (`303 -> 403`) | `100` (`403 -> 503`) |
| **AI Candidate Count** | `95` (95%) | `61` (61%) |
| **Deterministic Fallback Count** | `5` (5%) | `39` (39%) |
| **Failed Count** | `0` | `0` |
| **EvidenceSpans Extracted** | `262` | `166` |
| **Total Duration** | ~`300,000 ms` (~5.0 min) | `190,843 ms` (`3.18 min`) |
| **Effective Throughput** | `~20.0 records/min` | `31.44 records/min` (**1.57x**) |
| **Avg Latency / Record** | `3,474 ms` | `5,707 ms` (inflated by 429 retries) |
| **P95 Latency / Record** | `N/A` | `21,727 ms` |
| **Total DB Write Time (sum across workers)** | `N/A` | `173,159 ms` |
| **429 Rate Limit Errors / Retries** | `N/A` | `126` rate-limit errors / `87` retries |
| **Prompt / Output Tokens** | `76,917` / `34,131` | `47,455` / `18,217` |
| **Remaining Unclassified** | `4,169 / 4,572` | `4,069 / 4,572` (**11.00% classified**) |

**Key Empirical Finding:** At `60 RPM` (`concurrency: 3`), the current Gemini API key tier generated `126` HTTP `429` rate-limit errors, causing `39` records to exhaust retries and fall back to deterministic classification (vs. only `5%` fallback at `20 RPM`). Running the remaining `4,069` records at `--concurrency 2 --max-rpm 25` (or `20`) is recommended to preserve ~95% AI classification quality (~`163–204` min), unless the API tier quota is raised or Async Batch API is used.

### 3. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **106 / 106 tests passed** across **16 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**28 / 28** routes built cleanly)

---

## Phase 2B — Final Classification Rate-Limit & Quality Validation (Verified)

### 1. Root-Cause Investigation: Rate Limiting & Evidence-Span Counts
1. **Why 126 HTTP 429 errors produced 87 retries and 39 fallbacks (`src/services/classification.ts`):**
   - Each record ran `for (let attempt = 1; attempt <= 3; attempt++)`, calling `enforceRateLimit` before each attempt (so retries counted toward RPM and all workers shared module-level `recentRequestTimestamps` + `rateLimitChain`).
   - Attempts 1 and 2 incremented `rateLimitErrors` and `retryCount` (`500 * 2^(attempt-1)` ms = 1.5s total backoff — too short for a 60s RPM quota reset). Attempt 3 incremented `rateLimitErrors` without retrying (`attempt < 3` false), falling back to `deterministicClassify()`. Thus `39` exhausted records (`117` errors, `78` retries) + `9` recovered retries = `126` errors and `87` retries (`126 - 87 = 39`). No record fell back on a single 429.
2. **Why `EvidenceSpan`s dropped from 262 (`20 RPM` baseline) to 166 (`60 RPM`):**
   - Verified directly against Supabase (`AIClassification` + `EvidenceSpan`):
     - **Deterministic fallbacks emit 1 span:** `39` fallbacks in the 60 RPM batch produced `39` spans (`1.00` avg) vs. `5` fallbacks (`5` spans) in the 20 RPM baseline.
     - **Shorter review text in newer batch:** Batch `403->503` averaged `256.63` chars (`aiAvgSpans: 2.08` across 61 AI records) vs. `339.98` chars (`aiAvgSpans: 2.71` across 95 AI records) in batch `303->403`. Zero persistence failures or prompt/extraction changes occurred.
3. **Limiter & Transaction Hardening Applied (`src/services/classification.ts`):**
   - Added minimum inter-request spacing (`floor(60_000 / effectiveRpm)`) inside `enforceRateLimit`, shared `rateLimitCooldownUntil` on `429` (`15_000 * attempt + jitter`), and `{ maxWait: 10_000, timeout: 20_000 }` on `prisma.$transaction` to prevent 5s interactive transaction timeouts on remote Supabase writes.

### 2. Three-Way Controlled 100-Record Benchmark Comparison

| Metric | Run 1 (`20 RPM`, sequential) | Run 2 (`60 RPM`, `concurrency=3`) | Run 3 (`20 RPM`, `concurrency=2`) |
| --- | --- | --- | --- |
| **Selected / Processed** | `100` / `100` (`303->403`) | `100` / `100` (`403->503`) | `100` / `97` (`503->600`) |
| **AI Candidate Count** | `95` (95.0%) | `61` (61.0%) | `96` (**99.0%** of processed) |
| **Deterministic Fallback Count** | `5` (5.0%) | `39` (39.0%) | `1` (**1.0%**) |
| **Failed / Skipped Records** | `0` / `0` | `0` / `0` | `3` (DB tx timeout before 20s fix) / `0` |
| **HTTP 429 Errors / Retries** | `N/A` | `126` / `87` | **`3` / `3`** (all recovered) |
| **EvidenceSpans Extracted** | `262` | `166` | **`233`** |
| **Total Duration** | ~`300,000 ms` (~5.0 min) | `190,843 ms` (`3.18 min`) | `367,722 ms` (`6.13 min`) |
| **Effective Throughput** | ~`20.0 records/min` | `31.44 records/min` | `15.83 records/min` |
| **Avg / P95 Latency** | `3,474 ms` / `N/A` | `5,707 ms` / `21,727 ms` | `7,177 ms` / `18,834 ms` |
| **Prompt / Output Tokens** | `76,917` / `34,131` | `47,455` / `18,217` | `76,342` / `31,986` |
| **Remaining Unclassified** | `4,169 / 4,572` | `4,069 / 4,572` | **`3,972 / 4,572`** (**13.12% classified**) |

### 3. Human-Reviewed Classification Quality Status
- `HumanReview`: `0` rows | `GoldenSetRecord`: `0` rows | `EvaluationRun`: `0` rows.
- Actual classification accuracy against human ground truth remains **unverified** until human reviewers annotate Golden Set records.

### 4. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **106 / 106 tests passed** across **16 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**28 / 28** routes built cleanly)

---

## Phase 2B — Staged Full-Corpus Execution (Halted at Stage 1 on 500 RPD Quota)

### 1. Preflight & Stage 1 Execution (`--batch-size 200 --concurrency 2 --max-rpm 20`)
- **Preflight Verified:** `4,572` eligible active `SourceRecord`s, `600` classified, `3,972` remaining; all `3` previously failed records (`cmx6eev4c02dir2s3m3brput3`, `cmx6eev4c02d5r2s3l5t0rnmb`, `cmx6eev4c02d6r2s33873h0sd`) confirmed eligible with `0` existing classifications.
- **Stage 1 Partial Progress & Controlled Halt:**
  - Persisted **`129` new records** (`600 -> 729` total classified) before halting execution due to a sudden spike in `DETERMINISTIC_FALLBACK` (`30` consecutive fallbacks at `httpStatus: 502` / HTTP `429`).
  - Direct Gemini API diagnostic confirmed the exact blocker: `GenerateRequestsPerDayPerProjectPerModel-FreeTier` (`generativelanguage.googleapis.com/generate_content_free_tier_requests`, limit **`500` requests/day** on `gemini-3.5-flash-lite`, `retryDelay: 44193s` / ~12h 16m).
  - Stages 2–5 (`3,843` remaining records) were **not** started to avoid classifying the remaining corpus as deterministic fallbacks.

### 2. Verified Corpus Integrity State (Post-Halt)
- **Total Eligible Active Records:** `4,572`
- **Total Classified (`uc-taxonomy-v1.0.0`):** `729 / 4,572` (**15.94%**)
- **AI Candidates vs. Deterministic Fallbacks:** `640` `AI_CANDIDATE` (**87.79%**) | `89` `DETERMINISTIC_FALLBACK` (**12.21%**)
- **Duplicate `AIClassification` Records:** `0` (`sourceRecordId` uniqueness verified via SQL group query)
- **Remaining Eligible Unclassified:** `3,843`
- **Human Ground Truth:** `HumanReview = 0`, `GoldenSetRecord = 0`, `EvaluationRun = 0` (accuracy against human ground truth remains unverified).

### 3. Next Action Required to Resume Stages 2–5
- Upgrade the Gemini API project/key from Free Tier (`500` RPD) to a paid/Tier-1 billing tier (or wait ~12h 16m per 500-request daily window), then resume `scripts/classify_corpus.ts` at `--concurrency 2 --max-rpm 20`.

---

## Phase 2B — Gemini API Billing, Model & Batch Processing Assessment (Verified)

### 1. Model Verification (`gemini-3.5-flash-lite`)
- **Live Model Metadata (`ai.models.get`):**
  - `name`: `models/gemini-3.5-flash-lite` | `version`: `3.5-flash-lite-07-2026` | `thinking`: `true`
  - **Context Limits:** `1,048,576` input tokens / `65,536` output tokens
  - **Supported Actions:** `generateContent`, `countTokens`, `createCachedContent`, `batchGenerateContent`
- **Official Pricing (per 1M tokens):**
  - **Free Tier:** \$0 (observed `500` RPD cap on `GenerateRequestsPerDayPerProjectPerModel-FreeTier`, ~20–30 RPM sustained ceiling)
  - **Paid Tier (Standard Online):** **\$0.30 / 1M input**, **\$2.50 / 1M output** (includes thinking tokens)
  - **Paid Tier (Batch API — 50% discount):** **\$0.15 / 1M input**, **\$1.25 / 1M output**
- **API Key Project Status:** Verified via live `429` error that `GEMINI_API_KEY` is currently on a **Free Tier** Google AI Studio project. Exact Cloud Project ID/number should be confirmed in Google AI Studio (`aistudio.google.com`) before enabling billing.

### 2. Remaining Classification Cost Estimate (`3,843` Unclassified Records)
*(Computed from `301` verified `AI_CANDIDATE` runs: `239,741` input tokens, `102,490` output tokens; FX rate `₹93.10 / USD`. Estimates only — not actual billed invoices.)*

- **Observed Averages:** `796.48` input tokens/request | `340.50` output tokens/request (`avgRemainingChars = 306.76` chars/record)
- **Projected Totals (`3,843` requests):** **`3,060,879` input tokens** (~3.06M) | **`1,308,535` output tokens** (~1.31M)

| Pricing Mode | Base Estimate (USD / INR) | With +20% Contingency (USD / INR) |
| --- | --- | --- |
| **Standard Paid Online** (\$0.30 in / \$2.50 out) | **\$4.19** / **₹390.05** | **\$5.03** / **₹468.06** |
| **Batch API** (\$0.15 in / \$1.25 out) | **\$2.09** / **₹195.03** | **\$2.51** / **₹234.03** |

### 3. Gemini Batch API Architecture Evaluation
- **Model & SDK Support:** `gemini-3.5-flash-lite` supports `batchGenerateContent` and `@google/genai` exposes `ai.batches` (`InlinedRequest` / JSONL) with `GenerateContentConfig` (`responseMimeType: "application/json"`, `temperature: 0.1`).
- **Record Mapping & Idempotency:** `InlinedRequest.metadata: { sourceRecordId }` (or JSONL `key`) maps responses back to `SourceRecord.id`. Per-item `InlinedResponse.error` allows failed items to remain unclassified for safe retry without writing fallback rows.
- **Span Validation & DB Persistence:** Requires a lightweight batch-adapter (~100–150 LOC) reusing `ClassificationOutputSchema`, `extractValidatedSpans()`, and `prisma.$transaction(..., { maxWait: 10_000, timeout: 20_000 })`.
- **Quota Ceiling:** Tier 1 Batch API allows up to **10,000,000 enqueued tokens** (~3.06M estimated input fits in 1–2 jobs) without per-minute RPM contention.

### 4. Execution Options Comparison
- **Option A (Wait for Free Tier 500 RPD Resets):** \$0 cost, **~8–10 days** (accounting for retries), high operational friction, high risk of fallback spikes if quota resets are hit mid-batch.
- **Option B (Upgrade to Paid Tier + Controlled Online `20–40 RPM`):** **\$4.19–\$5.03** (₹390–₹468), **~1.5–3.2 hours** (at 20–40 RPM), zero new code needed (just add budget/no-fallback guard), high reliability.
- **Option C (Upgrade to Paid Tier + Gemini Batch API):** **\$2.09–\$2.51** (₹195–₹234), **~2–24 hours async SLA**, requires ~100–150 LOC batch adapter, highest quota headroom (10M enqueued tokens, zero RPM throttling).

### 5. Recommended Cost & Safety Controls
- **Hard Spend Cap:** **\$8.00 USD** (~₹745 INR) project budget alert/limit in Google Cloud Billing + script-level `--max-spend-usd 8.00` cutoff.
- **No Silent Fallback on Quota:** Add `--fail-on-quota` guard so `429` / `RESOURCE_EXHAUSTED` leaves records unclassified for retry instead of persisting `DETERMINISTIC_FALLBACK`.

---

## Phase 2B — Zero-Cost Corpus Completion & Evidence-Led Discovery (Completed)

### 1. Groww Reference Architecture Adaptations (`groww-sip-discovery-main`)
- Adapted explicit per-record model/version provenance (`classificationSource`, `modelIdentifier`), resumable idempotency (`classifications: { none: ... }`), abstention (`UNKNOWN` / `INSUFFICIENT_EVIDENCE` when text lacks signals), verbatim quote grounding (`extractValidatedSpans`), and paced execution without adding paid services or Groww-specific taxonomy.

### 2. Zero-Cost Offline Heuristic Classification (`src/services/offlineClassifier.ts`, `scripts/classify_offline.ts`)
- Frozen Gemini execution at `640` `AI_CANDIDATE` and `89` `DETERMINISTIC_FALLBACK` (`729` total unchanged).
- Processed all remaining **`3,843`** eligible empirical records in 8 concurrent batches (`879,159 ms` / `14.65 min`, `0` failures, `0` skipped, `6,579` new verbatim `EvidenceSpan`s, **\$0.00 API cost**) under distinct provenance `OFFLINE_HEURISTIC` (`offline-heuristic-v2.0.0`).
- **Final Corpus Integrity (Verified in Supabase):**
  - **Total Eligible Empirical Records:** `4,572`
  - **Gemini AI (`AI_CANDIDATE`):** `640` (**14.00%**)
  - **Prior Fallback (`DETERMINISTIC_FALLBACK`):** `89` (**1.95%**)
  - **Offline Heuristic (`OFFLINE_HEURISTIC`):** `3,843` (**84.05%**)
  - **Remaining Unclassified:** `0` | **Duplicate Classifications:** `0` | **Total Empirical `EvidenceSpan`s:** `8,201`
  - **Human Ground Truth:** `HumanReview = 0`, `GoldenSetRecord = 0`, `EvaluationRun = 0` (human-reviewed accuracy remains unverified).

### 3. Separate Synthetic Scenario Library & Evidence-Led Discovery (`src/services/syntheticScenarios.ts`, `src/services/discoverySynthesis.ts`, Dashboard UI)
- Created `SYNTHETIC_SCENARIO_LIBRARY` (`12` scenarios across all 12 Urban Company domains) with `provenance: "SYNTHETIC_SCENARIO"`, `isEmpirical: false`, and `excludedFromEmpiricalDenominator: true`.
- Updated `/api/analytics`, `/api/themes/suggest`, `OverviewSection.tsx`, `ClassificationReviewSection.tsx`, and `ThemesInsightsSection.tsx` to separate processing modes (`640` Gemini, `89` prior fallback, `3,843` offline heuristic, `12` synthetic scenarios) and evaluate exploratory themes + the 3 opportunity candidates honestly against `1,896` positive counterevidence records (`MIXED_CHALLENGED_BY_POSITIVE_SIGNALS`).

### 4. Verification Gates (`VERIFIED`)
- `npx tsc --noEmit`: Passed (exit code 0)
- `npx vitest run`: **110 / 110 tests passed** across **17 test files**
- `npm run lint`: Passed (`No ESLint warnings or errors`)
- `npm run build`: Passed (**28 / 28** routes built cleanly)

---

## Phase 2B — Final Corpus Quality Validation & Discovery Audit (Completed)

### 1. Audit Artifacts Created (`docs/research/phase-2b/`)
- `FINAL_CORPUS_QUALITY_AUDIT.md`: Provenance-split integrity (`8,201 / 8,201` = `100.00%` exact `EvidenceSpan` offset grounding), abstention rates (`24.12%` offline vs `0.47%` Gemini), `OTHER_UNCATEGORIZED` (`24.82%` offline), and `NONE_OR_PRAISE` negation false-positive risk (`43.56%` offline vs `30.31%` Gemini).
- `HUMAN_VALIDATION_PROTOCOL.md`: Reproducible `150`-record stratified sample (`50` Gemini / `25` Fallback / `75` Offline) via `GET /api/evaluation/sample` and `ClassificationReviewSection.tsx`, with `computeProvenanceSplitEvaluation()` suppressing accuracy when `humanLabeledCount === 0`.
- `DISCOVERY_SYNTHESIS_AUDIT.md`: Six largest themes, source-linked `EvidenceSpan` traceability, and sensitivity comparison (`4,572` full corpus vs `729` excluding `OFFLINE_HEURISTIC` — opportunity ordering unchanged, `TIMING_DELAYS` #1 negative friction in Gemini-only).
- `PHASE_2B_EXIT_CRITERIA.md`: Complete `EvidenceSpan` (`8,264`) & `SourceOccurrence` (`8,674` total = `6,662` eligible + `2,012` excluded -> `4,572` unique) reconciliation and Phase 2B exit checklist.
- `CORRECTION_AND_OCCURRENCE_RECONCILIATION.md`: Negation-aware sentiment fix (`offline-heuristic-v2.1.0`, `-104` false-positive `NONE_OR_PRAISE`, `+99` `NEGATIVE`) and exact `SourceOccurrence` reconciliation.

---

## Phase 2B -> Phase 3 — Autonomous AI Adjudication, Corpus v2.2.0, PM Handoff & Companion MVP (Completed)

1. **Autonomous AI Adjudication (`prisma/schema.prisma` `AIReview`, `src/services/aiAdjudication.ts`, `scripts/adjudicate_150.ts`):**
   - Adjudicated all `150` stratified sample records (`50` `AI_CANDIDATE`, `25` `DETERMINISTIC_FALLBACK`, `75` `OFFLINE_HEURISTIC`) with `reviewerProvenance: "AI_REVIEWED"` (`75` ACCEPT `50.0%`, `73` CORRECT `48.67%`, `2` REJECT `1.33%`, `0` fake `HumanReview`s).
2. **Corpus Improvement (`offline-heuristic-v2.2.0`):**
   - Added adjudicated pricing, warranty/support, timing, conduct, and quality patterns; re-classified `3,843` offline rows in-place (`0` failures, `0` duplicates, `8,489` total empirical spans).
3. **CX Intelligence, Opportunity Decision & PRD (`docs/research/phase-2b/CUSTOMER_EXPERIENCE_INTELLIGENCE.md`, `docs/product/OPPORTUNITY_DECISION_REPORT.md`, `docs/product/PRODUCT_REQUIREMENTS_DOCUMENT.md`):**
   - Selected **Home Care & Recovery Companion** (`52/55` rubric score; #1 across all 4 sensitivity views).
4. **Consumer MVP Enhancement (`src/app/companion/page.tsx`, `docs/product/MVP_IMPLEMENTATION_REPORT.md`, `docs/research/phase-2b/FINAL_QA_REPORT.md`):**
   - Added interactive **Post-Service Issue & Warranty Recovery Tracker** (demo workflow) to `/companion`.

---

## Consumer Product Experience Upgrade (`/companion` Redesign) (Completed)

1. **4-Destination Consumer Architecture (`src/components/companion/{CompanionShell,HomeDashboard,MyServicesView,CareRecoveryView,AICompanionView,types}.tsx`, `src/app/companion/page.tsx`):**
   - Replaced cramped 430px mockup with a responsive consumer web & mobile layout (`Home`, `My Services`, `Care & Recovery`, `AI Companion`), modal Add/Edit Service flow, 5-stage Recovery Tracker, and conversational AI Companion.
2. **Demo Household & Data Hygiene (`src/services/companion/companionService.ts`, `src/app/api/companion/checklists/route.ts`):**
   - Removed 6 empty malformed test profiles (`dg/vcv/ffgh`, `est/test`) from Supabase and seeded `1` open (`AWAITING_ACTION`) + `1` resolved (`RESOLVED`) `DEMO_DATA` recovery issues.
3. **Browser & Engineering QA (`VERIFIED`):**
   - `npx tsc --noEmit`, `npx vitest run` (**120 / 120** across **20 files**), `npm run lint`, and `npm run build` (**29 / 29** routes) all passed; browser verified at `1440px`, `768px`, `390px`, and `375px` with zero console/HTTP errors and zero horizontal overflow.
4. **Provenance Consistency Fix (`companionService.ts`, `aiCompanion.ts`, `src/components/companion/*`):**
   - Fixed `createServiceMemoryRecord` and `SavedFactCitation` so `isDemo: true` records persist and render `DEMO_DATA` consistently across Recent Service Activity, My Services cards, Service Details, Care & Recovery, and AI Companion citations, while preserving `CUSTOMER_ENTERED` and `AI_SUGGESTED` separately.
