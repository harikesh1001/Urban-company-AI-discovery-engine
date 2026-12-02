# Phase 3A — Entity-Relationship (ER) Diagram Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-ER-3A-003-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R2`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Revision Corrections Summary

This revision synchronizes the ER diagrams with [`PHASE_3A_DOMAIN_MODEL.md`](./PHASE_3A_DOMAIN_MODEL.md) and reflects the Phase 3B PostgreSQL-first MVP architecture:
1. Added **`SourceOccurrence`** and removed `UNIQUE(contentHash)` on `SourceRecord` so duplicate analytical texts share canonical analysis without losing distinct source URLs, platforms, collection dates, or provenance.
2. Enforced both claim-level **`EvidenceSpan`** AND exact verified **`SourceOccurrence` (`sourceOccurrenceId`)** links across all citation junctions (`ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`) so every citation resolves unambiguously to its original platform and URL even when content is deduplicated.
3. Explicitly scoped **19 Assignment MVP Prisma Models** vs **12 Deferred Conceptual Entities** (`ConversationThread`, 4 taxonomy lookup tables, `Annotation`, `InsightTheme`, `ResearchInvestigation`, `ResearchDecision`, multi-role `User`, `AuditEvent`).
4. Standardized on **PostgreSQL (Supabase Free Tier)** as the **single Prisma datasource provider**—eliminating parallel SQLite and PostgreSQL application schemas.
5. Removed `rawContent` persistence from `SourceRecord`, storing only `sanitizedContent` and `rawContentSha256`.

---

## 2. Complete System Entity-Relationship Overview

```mermaid
erDiagram
    Source ||--o{ SourceCollectionRun : "executes"
    Source ||--o{ SourceOccurrence : "hosts"
    Source ||--o{ ConversationThread : "contains"
    SourceCollectionRun ||--o{ SourceOccurrence : "captures"
    ConversationThread ||--o{ SourceOccurrence : "groups"
    SourceRecord ||--o{ SourceOccurrence : "appears_as"
    SourceRecord ||--o{ EvidenceSpan : "anchors"
    SourceRecord ||--o{ AIClassification : "classified_by"
    SourceRecord ||--o| GoldenSetRecord : "benchmarked_in"

    ClassificationDimension ||--o{ ClassificationLabel : "defines"
    ClassificationVersion ||--o{ AIClassification : "governs"
    ClassificationVersion ||--o{ ThemeVersion : "interprets"
    AIClassification ||--o{ RecordClassificationLabel : "assigns"
    ClassificationLabel ||--o{ RecordClassificationLabel : "tags_record"
    EvidenceSpan ||--o{ RecordClassificationLabel : "evidences"
    AIClassification ||--o{ HumanReview : "reviewed_in"

    ResearchTheme ||--o{ ThemeVersion : "evolves"
    ThemeVersion ||--o{ ThemeClassification : "tagged_with"
    ClassificationLabel ||--o{ ThemeClassification : "categorizes_theme"
    ThemeVersion ||--o{ ThemeEvidence : "cites"
    EvidenceSpan ||--o{ ThemeEvidence : "supports_or_contradicts"
    SourceOccurrence ||--o{ ThemeEvidence : "resolves_exact_origin"

    ResearchInsight ||--o{ InsightTheme : "synthesizes_from"
    ThemeVersion ||--o{ InsightTheme : "contributes_to"
    ResearchInsight ||--o{ InsightEvidence : "cites"
    EvidenceSpan ||--o{ InsightEvidence : "substantiates"
    SourceOccurrence ||--o{ InsightEvidence : "resolves_exact_origin"

    ResearchInsight ||--o{ ProductOpportunity : "informs"
    ProductOpportunity ||--o{ OpportunityEvidence : "cites"
    EvidenceSpan ||--o{ OpportunityEvidence : "validates"
    SourceOccurrence ||--o{ OpportunityEvidence : "resolves_exact_origin"

    ResearchInvestigation ||--o{ ResearchQuestion : "poses"
    ResearchInvestigation ||--o{ ResearchDecision : "concludes"
    GoldenSetRecord ||--o{ Annotation : "annotated_by"
    GoldenSetRecord ||--o{ EvaluationResult : "evaluated_in"
    EvaluationRun ||--o{ EvaluationResult : "produces"

    User ||--o{ SourceCollectionRun : "initiates"
    User ||--o{ HumanReview : "performs"
    User ||--o{ Annotation : "authors"
    User ||--o{ ThemeVersion : "commits"
    User ||--o{ ResearchDecision : "authorizes"
    User ||--o{ AuditEvent : "triggers"
```

---

## 3. Detailed Subgraph Specifications

### 3.1 Subgraph A: Sources, Occurrences, Deduplication & Evidence Spans

```mermaid
erDiagram
    Source {
        string id PK
        string sourceKey UK
        string name
        string domain
        string attributionTier
        boolean isPublic
        boolean isActive
        string accessMethod
    }

    SourceCollectionRun {
        string id PK
        string sourceId FK
        string initiatedByUserId FK
        datetime startedAt
        datetime completedAt
        string runStatus
        int recordsAttempted
        int recordsAccepted
        int recordsRejected
        int analyticalDuplicateCount
        int newOccurrenceCount
        string filterReasonCountsJson
        string failureReason
    }

    SourceRecord {
        string id PK
        string contentHash
        string rawContentSha256
        string sanitizedContent
        string normalizedEnglishText
        boolean isDuplicate
        string canonicalRecordId FK
        string domainScope
        string provenanceTier
        string researcherVerificationStatus
        string language
        boolean isExcludedFromAnalysis
        string exclusionReason
        boolean consentRecorded
        datetime consentCapturedAt
        string researchProtocolVersion
        boolean isTombstoned
        datetime tombstonedAt
        datetime createdAt
        datetime updatedAt
    }

    SourceOccurrence {
        string id PK
        string sourceRecordId FK
        string sourceId FK
        string collectionRunId FK
        string threadId FK
        string externalRecordId
        string sourceUrl
        string authorPseudonym
        datetime publishedAt
        string publicationDateStatus
        datetime collectedAt
        string verificationStatus
        string verificationMethod
        string verifiedByUserId FK
        datetime verifiedAt
        string verificationNotes
        string platformMetadataJson
    }

    ConversationThread {
        string id PK
        string sourceId FK
        string threadKey UK
        string externalThreadId
        string threadUrl
        string threadTitle
        string parentOccurrenceId
        datetime threadStartedAt
        datetime threadLastActivityAt
    }

    EvidenceSpan {
        string id PK
        string sourceRecordId FK
        string classificationId FK
        int startOffset
        int endOffset
        string exactText
        string spanType
        string spanIntegrityStatus
        string claimSupportAuditStatus
        string auditedByUserId FK
        datetime auditedAt
    }

    Source ||--o{ SourceCollectionRun : "executes"
    Source ||--o{ SourceOccurrence : "hosts"
    SourceCollectionRun ||--o{ SourceOccurrence : "collects"
    Source ||--o{ ConversationThread : "organizes"
    ConversationThread ||--o{ SourceOccurrence : "groups"
    SourceRecord ||--o{ SourceOccurrence : "appears_in"
    SourceRecord ||--o{ EvidenceSpan : "extracts"
```

### 3.2 Subgraph B: Multi-Label Classification & Human Review

```mermaid
erDiagram
    ClassificationDimension {
        string id PK
        string dimensionKey UK
        string displayName
        string description
        boolean isMultiSelect
        boolean isRequired
        string status
    }

    ClassificationLabel {
        string id PK
        string dimensionId FK
        string labelKey
        string displayName
        string definition
        string inclusionCriteria
        string exclusionCriteria
        string status
    }

    ClassificationVersion {
        string id PK
        string versionCode UK
        string schemaSnapshotJson
        string promptTemplateText
        string modelIdentifier
        boolean isActive
        datetime activatedAt
        datetime deprecatedAt
    }

    AIClassification {
        string id PK
        string sourceRecordId FK
        string classificationVersionId FK
        string classificationSource
        string modelIdentifier
        string customerRelationshipType
        string reportedRepeatBehavior
        string epistemicClaimBasis
        float confidenceScore
        string uncertaintyFlag
        string rawOutputJson
        string reviewStatus
        datetime createdAt
    }

    RecordClassificationLabel {
        string id PK
        string classificationId FK
        string labelId FK
        string evidenceSpanId FK
        string aspectSentiment
        string assignedBy
        boolean isActive
    }

    HumanReview {
        string id PK
        string classificationId FK
        string reviewerUserId FK
        string reviewOutcome
        string priorStateJson
        string correctedStateJson
        string rationale
        datetime reviewedAt
    }

    ClassificationDimension ||--o{ ClassificationLabel : "defines"
    ClassificationVersion ||--o{ AIClassification : "versions"
    AIClassification ||--o{ RecordClassificationLabel : "has_labels"
    ClassificationLabel ||--o{ RecordClassificationLabel : "applied_as"
    EvidenceSpan ||--o{ RecordClassificationLabel : "anchors"
    AIClassification ||--o{ HumanReview : "audited_by"
```

### 3.3 Subgraph C: Multi-Dimensional Themes, Versioning, Insights & Opportunities

```mermaid
erDiagram
    ResearchTheme {
        string id PK
        string themeKey UK
        string title
        string researchLane
        string domainScope
        string lifecycleState
        int currentVersionNumber
        string dominantDisplayCategory
        string dominantDisplayStage
        int repeatBlockerSeverity
        string curatedByUserId FK
        datetime createdAt
        datetime updatedAt
    }

    ThemeVersion {
        string id PK
        string themeId FK
        int versionNumber
        string titleSnapshot
        string definitionSnapshot
        string changeType
        string previousVersionId FK
        string predecessorThemeIdsJson
        string successorThemeIdsJson
        string taxonomyVersionId FK
        string changedByUserId FK
        string changeRationale
        datetime createdAt
        datetime retiredAt
    }

    ThemeClassification {
        string id PK
        string themeId FK
        string themeVersionId FK
        string labelId FK
        boolean isPrimaryDisplay
        datetime createdAt
    }

    ThemeEvidence {
        string id PK
        string themeVersionId FK
        string evidenceSpanId FK
        string sourceOccurrenceId FK
        string evidenceDirection
        boolean isRepresentative
        boolean claimSupportVerified
        string relevanceNote
        string addedByActor
        datetime addedAt
    }

    ResearchInsight {
        string id PK
        string insightCode UK
        string title
        string researchLane
        string directObservationSummary
        string aiInterpretationSummary
        string researcherInterpretation
        string unknownsAndLimitations
        string status
        datetime createdAt
    }

    InsightTheme {
        string id PK
        string insightId FK
        string themeVersionId FK
        string contributionRole
    }

    InsightEvidence {
        string id PK
        string insightId FK
        string evidenceSpanId FK
        string sourceOccurrenceId FK
        string evidenceRole
        string epistemicClaimBasis
        string reasoning
        datetime linkedAt
    }

    ProductOpportunity {
        string id PK
        string opportunityCode UK
        string insightId FK
        string title
        string problemStatement
        string proposedSolution
        string targetCohortScope
        boolean constraintsVerifiedZeroCost
        boolean noDiscountNoPartnerSupplyChange
        float severityScore
        float evidenceStrengthScore
        float potentialRepeatImpactScore
        float customerAddressabilityScore
        float assignmentFeasibilityScore
        float calculatedPriorityScore
        float pmOverrideScore
        string pmOverrideRationale
        string status
        datetime createdAt
    }

    OpportunityEvidence {
        string id PK
        string opportunityId FK
        string evidenceSpanId FK
        string sourceOccurrenceId FK
        string evidenceRole
        string relevanceRationale
        datetime linkedAt
    }

    ResearchTheme ||--o{ ThemeVersion : "evolves"
    ResearchTheme ||--o{ ThemeClassification : "multi_labeled"
    ThemeVersion ||--o{ ThemeClassification : "pins_labels"
    ThemeVersion ||--o{ ThemeEvidence : "cites_spans"
    ResearchInsight ||--o{ InsightTheme : "derived_from"
    ThemeVersion ||--o{ InsightTheme : "feeds"
    ResearchInsight ||--o{ InsightEvidence : "cites_spans"
    ResearchInsight ||--o{ ProductOpportunity : "spawns"
    ProductOpportunity ||--o{ OpportunityEvidence : "cites_spans"
```

### 3.4 Subgraph D & E: Investigations, Evaluation & Governance

```mermaid
erDiagram
    ResearchInvestigation {
        string id PK
        string slug UK
        string title
        string hypothesis
        string leadResearcherUserId FK
        string status
        datetime startedAt
    }

    ResearchQuestion {
        string id PK
        string investigationId FK
        string parentQuestionId FK
        string questionText
        string evidenceStatus
    }

    ResearchDecision {
        string id PK
        string investigationId FK
        string decisionTitle
        string conclusionSummary
        boolean isDefensibleConclusion
        int evidenceDenominator
        int counterEvidenceCount
        string limitationsAccepted
        string authorizedByUserId FK
        datetime decidedAt
    }

    GoldenSetRecord {
        string id PK
        string sourceRecordId FK
        string expectedRelationshipType
        string expectedRepeatBehavior
        string consensusLabelsJson
        string consensusSpansJson
        string difficultyTier
        boolean singleAnnotatorFlag
        string adjudicationNotes
        datetime curatedAt
    }

    Annotation {
        string id PK
        string goldenRecordId FK
        string annotatorUserId FK
        string annotatorRole
        string labelsJson
        string evidenceSpansJson
        string customerRelationshipType
        string reportedRepeatBehavior
        datetime createdAt
    }

    EvaluationRun {
        string id PK
        string datasetScope
        string classificationVersionId FK
        int totalEvaluatedRecords
        string perClassCountsJson
        string confusionMatrixJson
        float spanIntegrityRate
        float humanAuditedClaimSupportRate
        float macroF1
        float interAnnotatorAgreementKappa
        string sampleLimitationNotes
        datetime runTimestamp
    }

    EvaluationResult {
        string id PK
        string evaluationRunId FK
        string goldenRecordId FK
        string dimensionKey
        string expectedLabel
        string predictedLabel
        boolean classificationAgreementPassed
        boolean spanIntegrityPassed
        string claimSupportAuditOutcome
        boolean isMeaningfulError
    }

    AIInteractionLog {
        string id PK
        string sourceRecordId FK
        string modelUsed
        string classificationSource
        string promptVersion
        string sanitizedPromptPayload
        string rawResponsePayload
        string citedEvidenceSpanIdsJson
        string humanReviewStatus
        int executionTimeMs
        int httpStatus
        string errorMessage
        datetime createdAt
    }

    User {
        string id PK
        string email UK
        string name
        string role
        boolean isActive
    }

    AuditEvent {
        string id PK
        string eventType
        string entityType
        string entityId
        string actorUserId FK
        string priorStateJson
        string newStateJson
        string rationale
        datetime createdAt
    }

    ResearchInvestigation ||--o{ ResearchQuestion : "poses"
    ResearchInvestigation ||--o{ ResearchDecision : "concludes"
    GoldenSetRecord ||--o{ Annotation : "annotated_by"
    GoldenSetRecord ||--o{ EvaluationResult : "benchmarked_in"
    EvaluationRun ||--o{ EvaluationResult : "outputs"
    User ||--o{ AuditEvent : "triggers"
```

---

## 4. Index & Integrity Constraints Matrix

### 4.1 Uniqueness Constraints

| Constraint | Table | Columns | Guarantee |
| :--- | :--- | :--- | :--- |
| `uq_source_key` | `Source` | `sourceKey` | Unique intake source channels |
| `uq_occurrence_ext` | `SourceOccurrence` | `(sourceId, externalRecordId)` | Prevents re-creating identical platform post occurrence |
| `uq_thread_key` | `ConversationThread` | `threadKey` | Idempotent thread lookup |
| `uq_label_dim` | `ClassificationLabel` | `(dimensionId, labelKey)` | Unique taxonomy label per dimension |
| `uq_annotation_user` | `Annotation` | `(goldenRecordId, annotatorUserId)` | Prevents duplicate/fabricated annotator rows per user |
| `uq_theme_key` | `ResearchTheme` | `themeKey` | Canonical theme identifier |
| `uq_theme_version` | `ThemeVersion` | `(themeId, versionNumber)` | Immutable sequential history |
| `uq_theme_class` | `ThemeClassification` | `(themeVersionId, labelId)` | Idempotent multi-label theme tagging |
| `uq_theme_evidence` | `ThemeEvidence` | `(themeVersionId, evidenceSpanId, sourceOccurrenceId)` | Prevents double-counting same span+occurrence while resolving exact source URL |
| `uq_insight_theme` | `InsightTheme` | `(insightId, themeVersionId)` | Prevents duplicate insight-to-theme-version links |
| `uq_insight_evidence` | `InsightEvidence` | `(insightId, evidenceSpanId, sourceOccurrenceId)` | Unique span+occurrence citation per insight |
| `uq_opp_evidence` | `OpportunityEvidence` | `(opportunityId, evidenceSpanId, sourceOccurrenceId)` | Unique span+occurrence citation per opportunity |

### 4.2 Analytical & Search Indexes (No Separate Vector DB)

```sql
-- Analytical deduplication (NON-UNIQUE hash lookup preserving multi-source occurrences)
CREATE INDEX idx_source_record_hash ON SourceRecord(contentHash);
CREATE INDEX idx_source_record_scope_tier ON SourceRecord(provenanceTier, domainScope, researcherVerificationStatus);

-- Source occurrences & temporal filtering
CREATE INDEX idx_occurrence_record ON SourceOccurrence(sourceRecordId);
CREATE INDEX idx_occurrence_pubdate ON SourceOccurrence(publishedAt DESC);
CREATE INDEX idx_occurrence_verif ON SourceOccurrence(verificationStatus);

-- PostgreSQL Full-Text Search (Production Foundation — No Vector DB)
-- Note: Local SQLite uses sanitizedContent LIKE/FTS5 fallback; Postgres uses GIN index
-- CREATE INDEX idx_source_record_fts ON SourceRecord USING GIN (to_tsvector('english', sanitizedContent));

-- Claim-level traceability & multi-label filtering
CREATE INDEX idx_span_record ON EvidenceSpan(sourceRecordId);
CREATE INDEX idx_rec_class_label ON RecordClassificationLabel(labelId, isActive);
CREATE INDEX idx_theme_class_label ON ThemeClassification(labelId);
CREATE INDEX idx_ai_class_behavior ON AIClassification(customerRelationshipType, reportedRepeatBehavior);
```

---

## 5. Single Prisma Provider Strategy (PostgreSQL First)

1. Notice in baseline commit `a3a459e`, legacy `prisma/schema.prisma` targets SQLite (`provider = "sqlite"`) from the inherited Groww codebase.
2. **Phase 3B Schema Standard:** **PostgreSQL (`provider = "postgresql"`)** on Supabase Free Tier is adopted as the **single Prisma provider**, subject to verifying free-tier Supabase availability and connectivity in Phase 3B Step 1.
3. **No Parallel Application Schemas:** We will **NOT** maintain dual SQLite and PostgreSQL schemas in `prisma/schema.prisma`, preventing FTS (`tsvector` GIN), JSONB, and array-type drift. `src/lib/db.ts` workspace-isolation guards remain verified in Vitest unit tests directly, while application persistence targets Supabase PostgreSQL exclusively once verified.
