# 03 — Discovery Engine Architecture and AI Processing

**Canonical Sources:** `prisma/schema.prisma`, `src/services/analytics.ts`, `src/services/classification.ts`, `src/services/offlineClassifier.ts`, `src/services/discoverySynthesis.ts`, `src/services/journeyIntelligence.ts`, `src/services/copilot.ts`, `src/lib/ttlCache.ts`

---

## A. End-to-End Analytical & Technical Pipeline

```mermaid
flowchart TD
  S["Collectors (Play Store, App Store, Manual Reddit)"] --> N["PII Scrubbing & SHA-256 Deduplication<br/>(src/lib/deduplication.ts, ingestion.ts)"]
  N --> E["Eligibility Screening (InstaHelp & Short Text Excluded)<br/>(src/services/screening.ts)"]
  E --> C1["Gemini Classification<br/>(640 AI_CANDIDATE)"]
  E --> C2["Deterministic Fallback<br/>(89 DETERMINISTIC_FALLBACK)"]
  E --> C3["Offline Heuristic v2.2.0<br/>(3,843 OFFLINE_HEURISTIC)"]
  C1 & C2 & C3 --> SP["EvidenceSpan Offset Extraction (8,489 spans)"]
  SP --> SY["Discovery Synthesis (8 Themes) & Journey (6 Stages)"]
  SY --> OP["Opportunity Ranking (52/55) & Read-Only Copilot"]
```
*Title: Discovery Engine End-to-End Pipeline | Unit: Unique `SourceRecord`s & `EvidenceSpan`s | Source: `src/services/*` | Limitation: Automated processing provenance does not imply human ground truth.*

---

## B. Classification Methodology & Model Provenance

- **Dimensions Classified per Record (`AIClassification`):**
  - `customerRelationshipType` (`7` values, defaulting to `UNCLEAR_RELATIONSHIP`)
  - `reportedRepeatBehavior` (`7` values, defaulting to `NO_REPEAT_INFORMATION`)
  - `epistemicClaimBasis` (`DIRECT_OBSERVATION`, `AI_INTERPRETATION`, `UNKNOWN`)
  - `aspectTagsJson` (multi-label array of `{ serviceCategory, frictionCategory, journeyStage, aspectSentiment }`)
  - `confidenceScore` (float or `null` for deterministic fallback) & `uncertaintyFlag` (`NONE`, `INSUFFICIENT_EVIDENCE`, `CONTRADICTORY_EVIDENCE`, `AMBIGUOUS_TIMELINE`, `FALLBACK_DEGRADED`)
- **Verified Model Provenance Counts (`n = 4,572` eligible records):**
  - `AI_CANDIDATE` (Gemini): **640** (`14.00%`)
  - `DETERMINISTIC_FALLBACK`: **89** (`1.95%`)
  - `OFFLINE_HEURISTIC` (`v2.2.0`): **3,843** (`84.06%`)
  - *Interpretation Rule:* These counts describe processing pathways, **not** model accuracy.

---

## C. Technical Architecture (Actual Implementation)

- **Frontend (`src/app/page.tsx`, `src/components/discovery/*`):** Next.js 15 App Router SPA shell (`WorkspaceShell.tsx`) with 10 modules, `ModuleProgressBanner` (real sub-request `%` on parallel fetches; indeterminate bars on single-request calls), `ModuleErrorBanner` with retry, and client query caching (`evidenceQueryCache`, `classificationQueueCache`).
- **Database (`prisma/schema.prisma`, PostgreSQL/Supabase):** Core research tables (`Source`, `SourceCollectionRun`, `SourceRecord`, `SourceOccurrence`, `EvidenceSpan`, `AIClassification`, `HumanReview`, `AIReview`, `GoldenSetRecord`, `ResearchTheme`, `ResearchInsight`, `ProductOpportunity`, `ResearchQuestion`, `EvaluationRun`, `AIInteractionLog`) + Companion tables (`HouseholdProfile`, `ServiceMemoryRecord`, `CareChecklistItem`, `CompanionInteraction`, `NextNeedPlan`, `ProductAnalyticsEvent`).
- **API Routes (`src/app/api/*`, `29` built routes):** `/api/health`, `/api/audit/qc`, `/api/analytics`, `/api/records`, `/api/themes`, `/api/themes/suggest`, `/api/journey`, `/api/opportunities`, `/api/evaluation`, `/api/copilot`, `/api/companion/*`.
- **Caching & Deduplication (`src/lib/ttlCache.ts`):** `getOrComputeCached(key, ttlMs, fn)` provides 5-minute (`300s`, `120s` for `/api/records`) server-side TTL caching with in-flight promise deduplication (bypassed under `VITEST`), paired with `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` headers and `POST` invalidation helpers.
- **Research Copilot (`src/services/copilot.ts`):** Read-only Prisma `OR` keyword retrieval across verified empirical `SourceRecord`s and `EvidenceSpan`s, Gemini synthesis when `GEMINI_API_KEY` is configured, and deterministic corpus-grounded fallback with explicit limitations and abstention when unsupported.
