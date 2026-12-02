# Phase 3A — API & Service Boundaries Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-API-3A-009-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R3`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Layered Clean Architecture & Implementation Status

> **Baseline Fact Check:** In baseline commit `a3a459e`, ONLY `src/lib/` core helpers (`db.ts`, `deduplication.ts`, `metrics.ts`, `quality_checks.ts`, `schemas.ts`, `scoring.ts`, `sourceVerification.ts`, `export-helpers.ts`) and a minimal shell (`src/app/page.tsx`) exist. The Domain Services (`src/services/*`), Auth middleware (`src/lib/auth.ts`), and Next.js Route Handlers (`/api/*`) documented below are **TARGET SPECIFICATIONS** to be built in Phase 3B/3C—they are **NOT YET IMPLEMENTED**.

```mermaid
flowchart TD
    subgraph Presentation["1. Presentation & Route Layer (Target Phase 3C)"]
        UI["App Router UI Pages (/app/*)"]
        API["Next.js Route Handlers (/api/*)"]
        AuthGuard["Server Auth & RBAC Middleware\n(requireRole + Session Verification)"]
        ZodVal["Zod Schema Validation\n(Payload Shape ONLY — Not Auth)"]
    end

    subgraph Services["2. Domain Service Layer (Target Phase 3B/3C)"]
        IS["Ingestion & Sanitization Service"]
        VS["Source Verification & Occurrence Service"]
        CS["Classification & Span Validator Service"]
        GS["Evidence Grouping & Theme Service"]
        SS["Insight & Opportunity Service"]
        RS["FTS + Filter Retrieval & Copilot Service"]
        ES["Evaluation & Quality Audit Service"]
    end

    subgraph DataLayer["3. Persistence & External Adapters"]
        Prisma["Prisma Client (src/lib/db.ts — Workspace Isolated)"]
        Gemini["Gemini 2.5 Flash Adapter (Free Tier)"]
        Fallback["Deterministic Fallback (Explicitly Tagged)"]
    end

    API --> AuthGuard --> ZodVal --> Services --> DataLayer
```

---

## 2. Deployment Mode, Protection & Input Validation Separation

> **Phase 3B Deployment Correction (Point 4):** The public Vercel deployment runs strictly as a **Read-Only Public Demo (`READ_ONLY_PUBLIC_MODE=true`)**, while researcher ingestion, classification, verification, and curation execute locally (via CLI scripts and local Next.js admin mode). **We do NOT build custom multi-role authentication or expose public write endpoints in Assignment V1.**

1. **Read-Only Public Surface Guard (`assertResearcherLocalOrProtected`):**
   - When `READ_ONLY_PUBLIC_MODE === 'true'` (mandatory in public Vercel production env), any write endpoint (`POST`/`PATCH`/`DELETE` on records, themes, reviews, evaluation) AND any unverified/raw-log endpoint returns `HTTP 403 Forbidden` (or is omitted from public routes), except **`POST /api/copilot/query`** (which is strictly **read-only**, queries `VALIDATED_RESEARCH` + `VERIFIED_PUBLIC` only, executes no DB mutations, and is rate-limited).
   - If remote admin access is ever needed over HTTP during local/tunnel work, an explicit server-side `RESEARCHER_ADMIN_SECRET` env check gates writes locally—never custom multi-role login tables.
2. **Input Validation (Zod):** Validates JSON payload shape, lengths, and enums. **Zod validation never constitutes authorization or environment protection.**

### Access Enforcement Rules for Public Read-Only Deployment (`READ_ONLY_PUBLIC_MODE=true`)
Server-side query wrappers MUST enforce database-level filtering before any payload leaves the server:
- **Allowed (Public Read-Only):** `VALIDATED_RESEARCH` themes/insights/opportunities + redacted `VERIFIED_PUBLIC` records + `ResearchQuestion` findings + sanitized summary views of `DISCOVERY_INTERVIEW` (5–6 interviews) and `MVP_USABILITY_TEST` (3+ MVP tests, reported separately) + read-only `EvaluationRun` summary metrics.
- **Strictly Blocked / Omitted (`HTTP 403`):** Tier 2 `UNVERIFIED_PUBLIC_CANDIDATE` records, Tier 4 `SYNTHETIC_TEST_FIXTURE` records (except optional clearly stamped engineering test summary if isolated), raw `AIInteractionLog` system prompt templates, private contact details, and all DB mutation endpoints.

---

## 3. Core Service Contracts (Target TypeScript Interfaces)

### 3.1 Ingestion, Occurrence & Sanitization Contracts

```typescript
export interface OccurrenceInput {
  sourceKey: string;
  externalRecordId?: string;
  sourceUrl?: string;
  authorHandle?: string; // Hashed in memory with source-scoped salt; never persisted raw
  publishedAt?: string;
  publicationDateStatus?: 'EXACT_TIMESTAMP' | 'DATE_ONLY' | 'UNKNOWN_DATE';
  platformMetadata?: Record<string, string | number | boolean>;
}

export interface IngestionInput {
  rawContent: string; // Scrubbed in memory immediately; NEVER persisted unsanitized
  domainScopeHint?: 'URBAN_COMPANY_SPECIFIC' | 'BROADER_HOME_SERVICES_CONTEXT';
  provenanceTier?: 'UNVERIFIED_PUBLIC_CANDIDATE' | 'GENUINE_INTERVIEW_NOTE' | 'RECONSTRUCTED_EXAMPLE' | 'SYNTHETIC_TEST_FIXTURE';
  consentMetadata?: {
    consentRecorded: boolean;
    consentCapturedAt: string;
    researchProtocolVersion: string;
  };
  occurrence: OccurrenceInput;
}

export interface IngestionResult {
  sourceRecordId: string;
  sourceOccurrenceId: string;
  contentHash: string;
  rawContentSha256: string;
  status: 'NEW_RECORD_AND_OCCURRENCE' | 'DUPLICATE_CONTENT_NEW_OCCURRENCE' | 'EXCLUDED';
  provenanceTier: string; // Never auto-promoted to VERIFIED_PUBLIC on collection
  exclusionReason?: string;
}
```

### 3.2 Classification, Fallback & Span Grounding Contracts

```typescript
export interface ClassificationResultDTO {
  classificationId: string;
  sourceRecordId: string;
  classificationSource: 'AI_CANDIDATE' | 'DETERMINISTIC_FALLBACK';
  modelIdentifier: string;
  customerRelationshipType:
    | 'CONFIRMED_UC_CUSTOMER'
    | 'UC_APP_OR_BRAND_MENTION_ONLY'
    | 'UC_SERVICE_EXPERIENCE_REPORTED'
    | 'GENERAL_HOME_SERVICES_EXPERIENCE'
    | 'COMPETITOR_OR_LOCAL_PROVIDER_EXPERIENCE'
    | 'SERVICE_PROFESSIONAL_OR_PARTNER_EXPERIENCE'
    | 'UNCLEAR_RELATIONSHIP';
  reportedRepeatBehavior:
    | 'REPEAT_BOOKING_EXPLICITLY_REPORTED'
    | 'EXPLICIT_NON_RETURN_REPORTED'
    | 'ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED'
    | 'SUBSEQUENT_NEED_REPORTED_PROVIDER_UNKNOWN'
    | 'NO_SUBSEQUENT_NEED_REPORTED'
    | 'NO_REPEAT_INFORMATION'
    | 'AMBIGUOUS_BEHAVIOR';
  labels: Array<{
    dimensionKey: string;
    labelKey: string;
    aspectSentiment?: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' | 'MIXED' | 'NOT_EXPRESSED' | 'UNCLEAR';
    evidenceSpanId?: string;
  }>;
  spans: Array<{
    spanId: string;
    exactText: string;
    startOffset: number;
    endOffset: number;
    spanIntegrityStatus: 'VERBATIM_MATCHED' | 'OFFSET_MISMATCH_REJECTED';
    claimSupportAuditStatus: 'UNAUDITED' | 'HUMAN_SUPPORTED' | 'OVERSTATED_INFERENCE' | 'UNRELATED_QUOTE';
  }>;
  reviewStatus: 'UNREVIEWED_CANDIDATE' | 'REQUIRES_HUMAN_REVIEW' | 'HUMAN_APPROVED' | 'HUMAN_REVISED';
}
```

### 3.3 Multi-Label Theme & Lifecycle Contracts

```typescript
export interface ThemeMutationInput {
  title: string;
  definition: string;
  domainScope: 'URBAN_COMPANY_SPECIFIC' | 'BROADER_HOME_SERVICES_CONTEXT';
  classificationLabelIds: string[]; // Multi-label via ThemeClassification (authoritative)
  dominantDisplayCategoryHint?: string; // Optional non-authoritative UI cache
  evidenceSpanLinks: Array<{
    evidenceSpanId: string;
    sourceOccurrenceId: string; // Mandatory exact verified SourceOccurrence FK
    evidenceDirection: 'SUPPORTS_THEME' | 'CONTRADICTS_THEME' | 'CONTEXTUAL_ONLY';
    isRepresentative?: boolean;
    relevanceNote: string;
  }>;
  changeRationale: string;
}

export interface IThemeService {
  groupEvidenceDeterministic(scope: 'URBAN_COMPANY_SPECIFIC' | 'BROADER_HOME_SERVICES_CONTEXT'): Promise<any>;
  promoteToValidated(themeId: string, actorName: string, rationale: string): Promise<any>;
  renameOrUpdateTheme(themeId: string, update: ThemeMutationInput, actorName: string): Promise<any>;
  splitTheme(themeId: string, children: ThemeMutationInput[], actorName: string, rationale: string): Promise<any>;
  mergeThemes(sourceThemeIds: string[], targetInput: ThemeMutationInput, actorName: string, rationale: string): Promise<any>;
  retireTheme(themeId: string, actorName: string, rationale: string): Promise<any>;
}
```

### 3.4 Retrieval & Grounded Copilot Contracts

```typescript
export interface CopilotQueryRequest {
  userQuery: string;
  domainScope?: 'URBAN_COMPANY_SPECIFIC' | 'BROADER_HOME_SERVICES_CONTEXT';
  laneFilter?: 'VALIDATED_RESEARCH' | 'EXPLORATORY_DISCOVERY';
  includeCounterevidence?: boolean; // Default true
}

export interface CopilotClaimBlock {
  statement: string;
  epistemicBasis: 'DIRECT_OBSERVATION' | 'AI_INTERPRETATION' | 'RESEARCHER_INTERPRETATION' | 'HYPOTHESIS' | 'UNKNOWN';
  citations: Array<{ evidenceSpanId: string; sourceOccurrenceId: string }>;
  counterevidenceCitations: Array<{ evidenceSpanId: string; sourceOccurrenceId: string }>;
}

export interface CopilotQueryResponse {
  status: 'ANSWERED_GROUNDED' | 'INSUFFICIENT_EVIDENCE' | 'RATE_LIMITED_FALLBACK_ONLY';
  summaryChallengeAndCaveats: string; // Explicitly states repeat-metric limits & counterpoints
  claims: CopilotClaimBlock[];
  retrievedEvidence: Array<{
    spanId: string;
    sourceRecordId: string;
    sourceOccurrenceId: string; // Exact verified SourceOccurrence resolved even under dedup
    platform: string;
    sourceUrl: string | null;
    publishedAt: string | null;
    exactQuote: string;
    provenanceTier: string;
    primaryResearchType: 'DISCOVERY_INTERVIEW' | 'MVP_USABILITY_TEST' | null;
    domainScope: string;
    customerRelationshipType: string;
    reportedRepeatBehavior: string;
  }>;
  modelUsed: string;
}
```

---

## 4. Retrieval Architecture (PostgreSQL FTS + Structured Filters — Single Provider)

1. **Single Provider Foundation:** PostgreSQL Full-Text Search (`to_tsvector` / `to_tsquery` over `SourceRecord.sanitizedContent` + `EvidenceSpan.exactText`) combined with structured SQL filters (`domainScope`, `provenanceTier`, `primaryResearchType`, `customerRelationshipType`, `reportedRepeatBehavior`, `aspectTagsJson`, `publishedAt` temporal band). No parallel SQLite schema or separate vector DB is maintained.
2. **Explicit Exclusion of Vector DB:** No Pinecone, Qdrant, Chroma, or pgvector dependency is introduced. Semantic embeddings are deferred unless post-Dec 13 evaluation demonstrates FTS + tag retrieval misses critical phrasing.
3. **Dual-Query Retrieval Protocol for Copilot:**
   - **Query A (Primary):** Ranked FTS + tag intersection matching query intent across `VERIFIED_PUBLIC` / `GENUINE_INTERVIEW_NOTE` (within `VALIDATED_RESEARCH` when requested).
   - **Query B (Active Counterevidence):** Negated/opposing outcome filter (`REPEAT_BOOKING_EXPLICITLY_REPORTED` when investigating friction, or high-severity friction when querying positive cases) + `CONTRADICTS_THEME` links.
   - **Abstention Gate:** If `< 2` verified spans match Query A, Copilot MUST return `status: 'INSUFFICIENT_EVIDENCE'` rather than synthesizing unsupported prose.

---

## 5. Planned API Route Matrix (Read-Only Public vs. Local Researcher Admin)

| Route | Method | Public Deployment (`READ_ONLY_PUBLIC_MODE=true`) | Local Researcher Admin (`IS_LOCAL_ADMIN=true`) | Key Function & Security Boundary |
| :--- | :---: | :---: | :---: | :--- |
| `/api/health` | `GET` | **ALLOWED** | **ALLOWED** | Returns Postgres connectivity check, model status, build hash. Zero secrets exposed. |
| `/api/records` | `GET` | **ALLOWED** *(Verified & Published Only)* | **ALLOWED** *(All Tiers)* | Public mode enforces `VERIFIED_PUBLIC` + published `GENUINE_INTERVIEW_NOTE` only. Tier 2/4 omitted. |
| `/api/records` | `POST` | **BLOCKED (`HTTP 403`)** | **ALLOWED (Local Only)** | Runs in-memory PII scrubbing, occurrence preservation, dedup; forces `UNVERIFIED_PUBLIC_CANDIDATE`. |
| `/api/records/[id]/verify` | `PATCH` | **BLOCKED (`HTTP 403`)** | **ALLOWED (Local Only)** | Executes 6-point inspection on `SourceRecord` + exact `SourceOccurrence`, sets `VERIFIED_PUBLIC`. |
| `/api/classifications/[id]/review` | `POST` | **BLOCKED (`HTTP 403`)** | **ALLOWED (Local Only)** | Submits `HumanReview` & semantic `claimSupportAuditStatus`. |
| `/api/themes` | `GET` | **ALLOWED** *(`VALIDATED_RESEARCH` Only)* | **ALLOWED** *(Both Lanes)* | Public demo restricted to validated themes with `sourceOccurrenceId` citations. |
| `/api/themes` / `/api/themes/[id]/transition` | `POST` / `PATCH` | **BLOCKED (`HTTP 403`)** | **ALLOWED (Local Only)** | Runs deterministic grouping, Promotion Gate, Rename, Merge, Split, Retire with `ThemeVersion`. |
| `/api/copilot/query` | `POST` | **ALLOWED** *(Read-Only, Rate-Limited, Validated-Only)* | **ALLOWED** | Pure read query (zero DB writes in public mode, or optional transient rate-limit counter); resolves exact `sourceOccurrenceId`. |
| `/api/audit/qc` | `GET` | **ALLOWED** *(Read-Only Summary)* | **ALLOWED** | Executes `src/lib/quality_checks.ts` `QC-01..10`. |
| `/api/evaluation/run` | `POST` | **BLOCKED (`HTTP 403`)** | **ALLOWED (Local Only)** | Runs evaluation against `GENUINE_PUBLIC_GOLD_SET` or tagged `SYNTHETIC_FIXTURE_SMOKE_TEST`. |
