# Phase 3A — API & Service Boundaries Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Framework:** Next.js 15 App Router & TypeScript Enterprise Clean Architecture

---

## 1. System Architecture & Service Layering

The Discovery Engine adheres to clean architecture principles, separating transport (HTTP / Next.js Route Handlers), business logic (Domain Services), and persistence (Prisma Repositories & Database Drivers).

```mermaid
flowchart TD
    subgraph PresentationLayer["Presentation Layer (Next.js 15 App Router)"]
        UI["React Server & Client Components (/app)"]
        Routes["API Route Handlers (/api/*)"]
    end

    subgraph DomainServiceLayer["Domain Service Layer (src/services/*)"]
        IS["IngestionService"]
        NS["NormalizationService"]
        CS["ClassificationService"]
        TS["ThemeService"]
        InS["InsightService"]
        OS["OpportunityService"]
        ES["EvaluationService"]
        AS["AuditService"]
        Copilot["CopilotQueryService"]
    end

    subgraph DataAccessLayer["Data Access & External Adapters"]
        Prisma["Prisma ORM Client (src/lib/db.ts)"]
        GeminiAdapter["Gemini AI Client (Free Tier)"]
        LocalFallback["Deterministic Rule-Based Fallback"]
    end

    Routes --> DomainServiceLayer
    DomainServiceLayer --> DataAccessLayer
```

---

## 2. Core Service Contracts (TypeScript Interfaces)

### 2.1 IngestionService & NormalizationService

```typescript
export interface IngestionInput {
  rawContent: string;
  sourceKey: string;
  externalRecordId?: string;
  canonicalUrl?: string;
  publishedAt?: string;
  provenanceTier?: 'VERIFIED_PUBLIC' | 'UNVERIFIED_PUBLIC_CANDIDATE' | 'GENUINE_INTERVIEW_NOTE';
}

export interface IngestionResult {
  recordId: string;
  contentHash: string;
  status: 'INGESTED' | 'DUPLICATE_SKIPPED' | 'FILTERED_OUT';
  provenanceTier: string;
  filterReason?: string;
}

export interface IIngestionService {
  ingestRecord(input: IngestionInput, actorUserId?: string): Promise<IngestionResult>;
  ingestBatch(inputs: IngestionInput[], actorUserId?: string): Promise<IngestionResult[]>;
}

export interface INormalizationService {
  normalizeText(raw: string): string;
  redactPII(text: string): { sanitizedText: string; redactedEntitiesCount: number };
  computeContentHash(cleanedText: string): string;
  detectLanguage(text: string): { languageCode: string; isSupported: boolean };
}
```

### 2.2 ClassificationService

```typescript
export interface ExtractedSpan {
  exactText: string;
  spanType: 'FRICTION' | 'PRAISE' | 'INTENT_SIGNAL' | 'REPEAT_BLOCKER';
  startOffset: number;
  endOffset: number;
}

export interface ClassificationResult {
  recordId: string;
  serviceCategory: string;
  journeyStage: string;
  frictionCategory: string;
  repeatBlockerSeverity: number;
  confidenceScore: number;
  explanation: string;
  spans: ExtractedSpan[];
  modelVersion: string;
}

export interface IClassificationService {
  classifyRecord(recordId: string, forceRecompute?: boolean): Promise<ClassificationResult>;
  verifySpanGrounding(cleanedContent: string, span: ExtractedSpan): boolean;
}
```

### 2.3 ThemeService, InsightService & OpportunityService

```typescript
export interface CreateThemeInput {
  title: string;
  shortDescription: string;
  detailedDescription: string;
  coreCategory: string;
  journeyStage: string;
  primaryFrictionType: string;
  repeatBlockerSeverity: number;
  evidenceSpanIds: string[];
}

export interface IThemeService {
  listThemes(filter: { lane?: 'EXPLORATORY' | 'VALIDATED'; category?: string }): Promise<any[]>;
  getThemeById(themeId: string): Promise<any>;
  createExploratoryTheme(input: CreateThemeInput, actorUserId: string): Promise<any>;
  promoteThemeToValidated(themeId: string, actorUserId: string): Promise<any>;
  createThemeVersion(themeId: string, summary: string, actorUserId: string): Promise<any>;
  splitTheme(themeId: string, childThemeInputs: CreateThemeInput[], actorUserId: string): Promise<any>;
  mergeThemes(sourceThemeId: string, targetThemeId: string, actorUserId: string): Promise<any>;
}

export interface IOpportunityService {
  generateOpportunity(insightId: string, actorUserId: string): Promise<any>;
  verifyZeroCostFeasibility(opportunityId: string): Promise<boolean>;
}
```

### 2.4 EvaluationService & CopilotQueryService

```typescript
export interface EvaluationRunSummary {
  runId: string;
  totalRecords: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  groundingAccuracy: number;
  unsupportedClaimRate: number;
  passedThresholds: boolean;
}

export interface IEvaluationService {
  executeGoldenBenchmarkRun(modelVersion: string): Promise<EvaluationRunSummary>;
}

export interface CopilotQueryRequest {
  userQuery: string;
  categoryFilter?: string;
  laneFilter?: 'EXPLORATORY' | 'VALIDATED';
}

export interface CopilotQueryResponse {
  answerMarkdown: string;
  citedEvidenceSpans: Array<{
    spanId: string;
    exactQuote: string;
    recordId: string;
    sourceName: string;
    canonicalUrl: string;
    provenanceTier: string;
  }>;
  confidenceScore: number;
  groundingPassed: boolean;
}

export interface ICopilotQueryService {
  answerQuery(request: CopilotQueryRequest, sessionToken: string): Promise<CopilotQueryResponse>;
}
```

---

## 3. Standardized API Response & Error Schema

All Next.js route handlers return JSON formatted according to standard envelope structures.

### Standard Success Envelope
```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "req_cuid_12345",
    "timestamp": "2026-11-30T18:30:00.000Z",
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalRecords": 184
    }
  }
}
```

### Standard Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "ERR_GROUNDING_FAILED",
    "message": "Span exactText cannot be mapped to character offsets in source record.",
    "details": {
      "recordId": "rec_88391",
      "attemptedSpan": "Technician demanded cash"
    }
  },
  "meta": {
    "requestId": "req_cuid_12346",
    "timestamp": "2026-11-30T18:30:01.000Z"
  }
}
```

---

## 4. Complete API Route Specifications

### 4.1 `/api/records`
- **`GET /api/records`**
  - **Query Parameters:** `category`, `friction`, `tier`, `verificationStatus`, `page`, `pageSize`, `search`.
  - **Role:** `PUBLIC_DEMO` (returns sanitized Tier 1/5 records), `RESEARCHER_REVIEWER` (returns all).
  - **Response:** Paginated array of `SourceRecord` summaries with extracted spans and classifications.
- **`POST /api/records`**
  - **Payload:** `IngestionInput` schema.
  - **Role:** `RESEARCHER_REVIEWER` or `SYSTEM_ADMIN`.
  - **Response:** `201 Created` with `IngestionResult`.

### 4.2 `/api/records/[id]`
- **`GET /api/records/[id]`**: Retrieve detailed record, raw content (redacted), full evidence spans, and classification history.
- **`PATCH /api/records/[id]`**: Update `researcherVerificationStatus` (e.g., promote Tier 2 $\rightarrow$ Tier 1). Requires `RESEARCHER_REVIEWER`.
- **`DELETE /api/records/[id]`**: Soft-delete / tombstone record. Requires `SYSTEM_ADMIN`.

### 4.3 `/api/themes`
- **`GET /api/themes`**
  - **Query Parameters:** `lane` (`EXPLORATORY` or `VALIDATED`), `category`, `status`.
  - **Response:** Array of themes with cited evidence counts, blocker severity, and latest version number.
- **`POST /api/themes`**
  - **Payload:** `CreateThemeInput`.
  - **Response:** `201 Created` with newly created exploratory or candidate theme.

### 4.4 `/api/themes/[id]` & `/api/themes/[id]/versions`
- **`GET /api/themes/[id]`**: Full theme detail including version history, cited evidence spans, and linked insights.
- **`PATCH /api/themes/[id]`**: Edit theme metadata or trigger Promotion Gate (`action: "PROMOTE_TO_VALIDATED"`).
- **`GET /api/themes/[id]/versions`**: Complete immutable historical log of `ThemeVersion` changes.

### 4.5 `/api/copilot/query`
- **`POST /api/copilot/query`**
  - **Payload:** `{ userQuery: string, categoryFilter?: string, laneFilter?: string }`.
  - **Response:** `CopilotQueryResponse` with answer Markdown and verified citation links.
  - **Enforcement:** Disallows synthesis from ungrounded claims; rate-limited to 10 RPM.

### 4.6 `/api/audit/qc`
- **`GET /api/audit/qc`**
  - **Query Parameters:** `runChecks: true`.
  - **Processing:** Executes decoupled test engine `QC-01` through `QC-10` against current database state.
  - **Response:** Complete JSON report with check statuses (`PASS`, `PARTIAL_PASS`, `FAIL`, `NOT_CHECKABLE`, `ERROR`).

### 4.7 `/api/evaluation/run`
- **`POST /api/evaluation/run`**
  - **Payload:** `{ modelVersion?: string, benchmarkSuite: "GOLDEN_SET_20" }`.
  - **Role:** `RESEARCHER_REVIEWER` or `SYSTEM_ADMIN`.
  - **Response:** `EvaluationRunSummary` with confusion matrix and precision/recall metrics.
