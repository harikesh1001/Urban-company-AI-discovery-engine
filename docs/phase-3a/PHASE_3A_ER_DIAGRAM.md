# Phase 3A — Entity-Relationship (ER) Diagram Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Target Storage Engines:** Local SQLite (Development / Testing) & Supabase Managed PostgreSQL (Production)

---

## 1. Overview and Architecture Context

This document provides the complete, normalized Entity-Relationship (ER) model and schema specification for the Urban Company Consumer Growth AI Discovery Engine. 

The data model is engineered to satisfy the rigorous requirements of:
1. **Auditable Evidence Provenance:** Strict lineage tracking from raw source URLs down to character-offset text spans (`EvidenceSpan`).
2. **Multi-Aspect AI & Human Classifications:** Poly-hierarchical tagging across service categories, customer journey stages, friction categories, intent signals, sentiment, and repeat blockers.
3. **Dual-Lane Research Synthesis:** Explicit separation between unverified machine conjectures (`EXPLORATORY`) and human-verified findings (`VALIDATED`), formalizing versioned themes, insights, and zero-cost digital product opportunities.
4. **Evaluation and Reproducibility:** Benchmark golden test suites, confusion metrics, and full interaction audit logs.
5. **Research Investigations & Decisions:** Tracking strategic hypotheses, customer repeat queries, and governance decisions.

---

## 2. Complete Entity-Relationship Model (Mermaid)

```mermaid
erDiagram
    Source ||--o{ SourceCollectionRun : "executes"
    Source ||--o{ SourceRecord : "originates"
    SourceCollectionRun ||--o{ SourceRecord : "collects"
    SourceRecord ||--o{ ConversationThread : "belongs_to"
    SourceRecord ||--o{ EvidenceSpan : "extracts"
    SourceRecord ||--o{ AIClassification : "annotated_by"
    SourceRecord ||--o{ Annotation : "receives"
    SourceRecord ||--o{ GoldenSetRecord : "anchors"

    ClassificationDimension ||--o{ ClassificationLabel : "defines"
    ClassificationVersion ||--o{ AIClassification : "generates"
    ClassificationLabel ||--o{ AIClassification : "applied_as"
    ClassificationLabel ||--o{ GoldenSetRecord : "targets"
    AIClassification ||--o{ HumanReview : "verified_by"

    EvidenceSpan ||--o{ ThemeEvidence : "supports"
    EvidenceSpan ||--o{ InsightEvidence : "substantiates"
    EvidenceSpan ||--o{ OpportunityEvidence : "validates"

    ResearchTheme ||--o{ ThemeVersion : "evolves"
    ThemeVersion ||--o{ ThemeEvidence : "cites"
    ResearchTheme ||--o{ ResearchInsight : "synthesizes"
    ResearchInsight ||--o{ InsightEvidence : "cites"
    ResearchInsight ||--o{ ProductOpportunity : "informs"
    ProductOpportunity ||--o{ OpportunityEvidence : "cites"

    ResearchInvestigation ||--o{ ResearchQuestion : "poses"
    ResearchInvestigation ||--o{ ResearchDecision : "concludes"
    ResearchTheme ||--o{ ResearchInvestigation : "investigated_in"

    EvaluationRun ||--o{ EvaluationResult : "produces"
    GoldenSetRecord ||--o{ EvaluationResult : "evaluates"

    User ||--o{ HumanReview : "conducts"
    User ||--o{ Annotation : "authors"
    User ||--o{ ResearchTheme : "curates"
    User ||--o{ ResearchDecision : "authorizes"
    User ||--o{ AuditEvent : "triggers"
```

---

## 3. Subgraph Architecture & Detailed Relationships

### 3.1 Subgraph A: Evidence and Provenance

Focuses on raw data acquisition, immutable content hashing, source lineage, conversation hierarchy, and exact character-level text span attribution.

```mermaid
erDiagram
    Source {
        string id PK
        string sourceKey UK
        string name
        string sourceType
        string sourceTier
        string baseUrl
        boolean isActive
        jsonb metadata
        datetime createdAt
        datetime updatedAt
    }

    SourceCollectionRun {
        string id PK
        string sourceId FK
        datetime collectionStartedAt
        datetime collectionCompletedAt
        string runStatus
        int recordsCollectedCount
        int recordsIngestedCount
        int recordsFilteredCount
        string filterReasonCounts
        string failureReason
        datetime createdAt
    }

    SourceRecord {
        string id PK
        string sourceId FK
        string collectionRunId FK
        string externalRecordId
        string canonicalUrl
        string contentHash UK
        string title
        string rawContent
        string cleanedContent
        string authorPseudonym
        datetime publishedAt
        datetime collectedAt
        string rawLanguage
        string normalizedLanguage
        string provenanceTier
        string researcherVerificationStatus
        string verificationNotes
        string customerLocationCity
        string serviceCategoryInferred
        jsonb metadata
        datetime createdAt
        datetime updatedAt
    }

    ConversationThread {
        string id PK
        string threadKey UK
        string rootExternalId
        int depth
        string parentRecordId FK
        int childRecordCount
        datetime threadStartedAt
        datetime threadLastActivityAt
        datetime createdAt
    }

    EvidenceSpan {
        string id PK
        string recordId FK
        int startOffset
        int endOffset
        string exactText
        string normalizedText
        string spanType
        string contextBefore
        string contextAfter
        float confidenceScore
        datetime createdAt
    }

    Source ||--o{ SourceCollectionRun : "executes"
    Source ||--o{ SourceRecord : "contains"
    SourceCollectionRun ||--o{ SourceRecord : "produces"
    SourceRecord ||--o{ ConversationThread : "threads"
    SourceRecord ||--o{ EvidenceSpan : "grounds"
```

### 3.2 Subgraph B: Classification and Human Annotation

Handles automated multi-dimensional labeling (dimension, label, version, confidence) paired with human verification and active learning reviews.

```mermaid
erDiagram
    ClassificationDimension {
        string id PK
        string dimensionKey UK
        string displayName
        string description
        boolean isMultiSelect
        datetime createdAt
    }

    ClassificationLabel {
        string id PK
        string dimensionId FK
        string labelKey UK
        string displayName
        string description
        int displayOrder
        datetime createdAt
    }

    ClassificationVersion {
        string id PK
        string versionNumber UK
        string promptTemplateVersion
        string modelIdentifier
        string temperatureSetting
        datetime deployedAt
        boolean isActive
    }

    AIClassification {
        string id PK
        string recordId FK
        string labelId FK
        string versionId FK
        float confidenceScore
        jsonb explanation
        string reviewStatus
        datetime createdAt
    }

    HumanReview {
        string id PK
        string classificationId FK
        string reviewerId FK
        string reviewAction
        string correctedLabelId FK
        string notes
        datetime reviewedAt
    }

    Annotation {
        string id PK
        string recordId FK
        string authorId FK
        string annotationType
        string targetText
        int startOffset
        int endOffset
        string content
        datetime createdAt
        datetime updatedAt
    }

    ClassificationDimension ||--o{ ClassificationLabel : "encompasses"
    ClassificationVersion ||--o{ AIClassification : "configures"
    ClassificationLabel ||--o{ AIClassification : "categorizes"
    AIClassification ||--o{ HumanReview : "audited_by"
    SourceRecord ||--o{ AIClassification : "classified_with"
    SourceRecord ||--o{ Annotation : "annotated_with"
```

### 3.3 Subgraph C: Research Synthesis (Themes, Insights, Opportunities)

Separates discoveries into `EXPLORATORY` and `VALIDATED` pipelines, linking qualitative insights directly to zero-cost digital product opportunities.

```mermaid
erDiagram
    ResearchTheme {
        string id PK
        string themeKey UK
        string title
        string shortDescription
        string detailedDescription
        string researchLane
        string verificationStatus
        string coreCategory
        string journeyStage
        string primaryFrictionType
        int repeatBlockerSeverity
        int evidenceCount
        string curatedById FK
        datetime createdAt
        datetime updatedAt
    }

    ThemeVersion {
        string id PK
        string themeId FK
        int versionNumber
        string title
        string description
        string changeSummary
        string changedById FK
        datetime createdAt
    }

    ThemeEvidence {
        string id PK
        string themeVersionId FK
        string evidenceSpanId FK
        float relevanceScore
        boolean isRepresentative
        string notes
        datetime addedAt
    }

    ResearchInsight {
        string id PK
        string themeId FK
        string insightStatement
        string rationale
        string impactHypothesis
        string repeatImpactDirection
        string status
        datetime createdAt
        datetime updatedAt
    }

    InsightEvidence {
        string id PK
        string insightId FK
        string evidenceSpanId FK
        string reasoning
        datetime linkedAt
    }

    ProductOpportunity {
        string id PK
        string insightId FK
        string title
        string problemStatement
        string proposedSolution
        string opportunityType
        string targetCohort
        int effortEstimateWeeks
        string impactEstimate
        boolean zeroCostFeasibilityFlag
        string status
        datetime createdAt
        datetime updatedAt
    }

    OpportunityEvidence {
        string id PK
        string opportunityId FK
        string evidenceSpanId FK
        string validationRole
        datetime linkedAt
    }

    ResearchTheme ||--o{ ThemeVersion : "tracks"
    ThemeVersion ||--o{ ThemeEvidence : "grounds"
    ResearchTheme ||--o{ ResearchInsight : "generates"
    ResearchInsight ||--o{ InsightEvidence : "grounds"
    ResearchInsight ||--o{ ProductOpportunity : "spawns"
    ProductOpportunity ||--o{ OpportunityEvidence : "grounds"
```

### 3.4 Subgraph D: Evaluation and System Audit

Tracks quantitative ML evaluation against a curated 20-record Golden Set and logs all interactive AI copilot activities and immutable system mutations.

```mermaid
erDiagram
    GoldenSetRecord {
        string id PK
        string sourceRecordId FK
        string expectedCategory
        string expectedJourneyStage
        string expectedFriction
        string expectedRepeatBlocker
        string expectedSpanText
        int expectedSpanStart
        int expectedSpanEnd
        string validationNotes
        datetime curatedAt
    }

    EvaluationRun {
        string id PK
        string runIdentifier UK
        string classificationVersionId FK
        datetime startedAt
        datetime completedAt
        int totalEvaluatedRecords
        float overallMacroPrecision
        float overallMacroRecall
        float overallMacroF1
        float spanGroundingAccuracy
        float unsupportedClaimRate
        jsonb detailedMetrics
        string executionStatus
    }

    EvaluationResult {
        string id PK
        string evaluationRunId FK
        string goldenSetRecordId FK
        string dimensionKey
        string expectedLabel
        string predictedLabel
        boolean isCorrect
        float confidence
        boolean spanGroundingPassed
        jsonb diagnosticLog
        datetime evaluatedAt
    }

    AIInteractionLog {
        string id PK
        string sessionToken
        string userPrompt
        string promptType
        string systemPromptVersion
        string modelUsed
        int tokensInput
        int tokensOutput
        int executionTimeMs
        string responseText
        jsonb citedEvidenceSpanIds
        float groundTruthGroundingScore
        datetime createdAt
    }

    AuditEvent {
        string id PK
        string eventType
        string entityType
        string entityId
        string actorUserId FK
        string ipAddressHash
        jsonb priorState
        jsonb newState
        string notes
        datetime createdAt
    }

    EvaluationRun ||--o{ EvaluationResult : "evaluates"
    GoldenSetRecord ||--o{ EvaluationResult : "benchmarks"
```

### 3.5 Subgraph E: Research Investigation and Governance

Structures the investigative loop: tracking specific hypotheses, question backlogs, and recorded product decisions.

```mermaid
erDiagram
    ResearchInvestigation {
        string id PK
        string slug UK
        string title
        string hypothesis
        string primaryCategory
        string status
        string targetAnchorCohort
        datetime startedAt
        datetime completedAt
        datetime createdAt
        datetime updatedAt
    }

    ResearchQuestion {
        string id PK
        string investigationId FK
        string questionText
        int priorityOrder
        string status
        string answerSummary
        datetime answeredAt
        datetime createdAt
    }

    ResearchDecision {
        string id PK
        string investigationId FK
        string title
        string decisionSummary
        string justification
        string status
        string authorizedById FK
        datetime decidedAt
        datetime createdAt
    }

    ResearchInvestigation ||--o{ ResearchQuestion : "poses"
    ResearchInvestigation ||--o{ ResearchDecision : "resolves"
    ResearchInvestigation ||--o{ ResearchTheme : "investigates"
```

---

## 4. Index Specifications & Critical Query Paths

To ensure sub-100ms response times on local SQLite and Supabase PostgreSQL without incurring infrastructure costs, the following indexes and constraints are specified.

### 4.1 Uniqueness and Integrity Constraints

| Constraint Name | Target Table | Columns | Purpose |
| :--- | :--- | :--- | :--- |
| `uq_source_key` | `Source` | `sourceKey` | Prevent duplicate source provider registrations |
| `uq_content_hash` | `SourceRecord` | `contentHash` | Immutable SHA-256 deduplication across runs |
| `uq_conv_thread_key` | `ConversationThread` | `threadKey` | Idempotent conversation thread grouping |
| `uq_dim_key` | `ClassificationDimension` | `dimensionKey` | Prevent dimension naming collisions |
| `uq_label_dim_key` | `ClassificationLabel` | `dimensionId, labelKey` | Ensure scoped label uniqueness |
| `uq_class_version` | `ClassificationVersion` | `versionNumber` | Immutability of AI prompt/model versions |
| `uq_theme_key` | `ResearchTheme` | `themeKey` | Canonical URI slug for research themes |
| `uq_theme_ver_num` | `ThemeVersion` | `themeId, versionNumber` | Sequential version numbering per theme |
| `uq_eval_run_id` | `EvaluationRun` | `runIdentifier` | Unique evaluation run execution tracking |
| `uq_investigation_slug` | `ResearchInvestigation` | `slug` | URL slug uniqueness for investigations |

### 4.2 Critical Path Performance Indexes

```sql
-- 1. Evidence Grounding & Highlighting
-- Query: Retrieve all verified spans for a given source record
CREATE INDEX idx_evidence_span_record ON EvidenceSpan(recordId);

-- Query: Retrieve spans citing a specific theme version or insight
CREATE INDEX idx_theme_evidence_span ON ThemeEvidence(themeVersionId, evidenceSpanId);
CREATE INDEX idx_insight_evidence_span ON InsightEvidence(insightId, evidenceSpanId);
CREATE INDEX idx_opp_evidence_span ON OpportunityEvidence(opportunityId, evidenceSpanId);

-- 2. Multi-Dimensional Search & Filtering
-- Query: Filter records by classification dimension and confidence threshold
CREATE INDEX idx_ai_class_label_conf ON AIClassification(labelId, confidenceScore);
CREATE INDEX idx_ai_class_record_status ON AIClassification(recordId, reviewStatus);

-- 3. Ingestion Deduplication and Temporal Lookups
-- Query: Check if URL or hash exists; sort by publication date
CREATE INDEX idx_source_record_hash ON SourceRecord(contentHash);
CREATE INDEX idx_source_record_pub_date ON SourceRecord(publishedAt DESC);
CREATE INDEX idx_source_record_tier_status ON SourceRecord(provenanceTier, researcherVerificationStatus);
CREATE INDEX idx_source_record_source_run ON SourceRecord(sourceId, collectionRunId);

-- 4. Research Synthesis Navigation
-- Query: List themes by lane (EXPLORATORY vs VALIDATED) and core category
CREATE INDEX idx_theme_lane_category ON ResearchTheme(researchLane, coreCategory, verificationStatus);
CREATE INDEX idx_theme_blocker_sev ON ResearchTheme(repeatBlockerSeverity DESC);

-- 5. Audit & Security Lookups
-- Query: Filter audit trails by entity and actor
CREATE INDEX idx_audit_entity ON AuditEvent(entityType, entityId);
CREATE INDEX idx_audit_actor_time ON AuditEvent(actorUserId, createdAt DESC);
CREATE INDEX idx_ai_log_time ON AIInteractionLog(createdAt DESC);
```

---

## 5. Storage Engine Compatibility Matrix

| Feature / Pattern | Local SQLite (Development & Vitest) | Supabase Managed PostgreSQL (Production) | Migration Strategy |
| :--- | :--- | :--- | :--- |
| **Primary Keys** | `TEXT` (UUID v4 or CUID2) | `TEXT` or `UUID` | Use CUID2 / UUID strings universally across Prisma |
| **JSON Storage** | `TEXT` (JSON serialized string) | `JSONB` (binary indexing) | Prisma handles mapping seamlessly via `Json` scalar |
| **Timestamps** | `TEXT` (ISO-8601 strings, e.g., `YYYY-MM-DDTHH:MM:SSZ`) | `TIMESTAMPTZ` (microsecond resolution) | Prisma `DateTime` abstraction handles timezone conversion |
| **Booleans** | `INTEGER` (`0` or `1`) | `BOOLEAN` (`true` or `false`) | Prisma `Boolean` scalar handles native conversion |
| **Full-Text Search** | SQLite `FTS5` virtual table (or `LIKE '%...%'`) | Postgres `tsvector` / `tsquery` with GIN indexes | Abstraction via repository query helper |
| **Foreign Key Cascades** | `PRAGMA foreign_keys = ON;` required | Enabled by default | Enforce via Prisma schema `onDelete: Cascade` |
| **Concurrency Control** | Optimistic locking via `version` column | Row-level locking (`SELECT FOR UPDATE`) & Optimistic | Optimistic locking on mutable entities (`ThemeVersion`) |

---

## 6. Data Integrity & Ingestion Rules

1. **Immutable Records:** Once ingested, `SourceRecord.rawContent` and `SourceRecord.contentHash` are strictly read-only. Updates are confined to `researcherVerificationStatus`, `verificationNotes`, and derived metadata.
2. **Span Boundary Integrity:** The application layer must guarantee that `EvidenceSpan.startOffset` and `endOffset` point to the exact slice `cleanedContent.slice(startOffset, endOffset) === exactText`. Any drift invalidates the span.
3. **Dual-Lane Isolation:** An `EXPLORATORY` theme cannot be linked to a `VALIDATED` insight or production opportunity until its `verificationStatus` transitions through the formal human verification gate.
4. **Zero Orphan Spans:** Foreign keys to `SourceRecord` enforce cascading deletes in test fixtures, but in production, soft-deletes or tombstone flags are utilized to preserve historical audit trails.
