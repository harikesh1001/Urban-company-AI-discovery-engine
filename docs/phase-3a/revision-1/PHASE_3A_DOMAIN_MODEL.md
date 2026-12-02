# Phase 3A — Normalized Domain Model Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-MODEL-3A-002-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R2`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Domain Modeling Philosophy & Revision Corrections

Revision 1 (`3A-R2`) resolves four architectural inconsistencies identified in the initial domain model:
1. **End-to-End Claim-Level Evidence Traceability:** `ThemeEvidence`, `InsightEvidence`, and `OpportunityEvidence` now mandatorily anchor via **`evidenceSpanId` (`EvidenceSpan`)** rather than bypassing spans to link only `SourceRecord`. Every research claim traces cleanly through `Opportunity -> OpportunityEvidence -> ResearchInsight -> InsightEvidence / InsightTheme -> ResearchTheme / ThemeVersion -> ThemeEvidence -> EvidenceSpan -> SourceRecord -> SourceOccurrence -> Source`.
2. **Duplicate Content vs. Source Provenance Preservation:** Removed the destructive `UNIQUE(contentHash)` constraint on `SourceRecord`. Analytical deduplication now clusters identical normalized text on `SourceRecord` while **`SourceOccurrence`** preserves every individual URL, platform, collection run, publication timestamp, and verification state across syndicated or repeated posts—without cross-platform author matching.
3. **True Multi-Dimensional, Multi-Label Themes:** Replaced single-valued mandatory `primaryCategory` and `journeyStage` constraints on `ResearchTheme` with **`ThemeClassification`** (many-to-many junction to `ClassificationLabel`) and **`RecordClassificationLabel`** on `AIClassification`. Any single summary field on `ResearchTheme` is strictly an optional derived display hint.
4. **Zero-Raw-PII Persistence Alignment:** Aligned `SourceRecord` storage with Security & Privacy (`3A-R3`): unsanitized raw content is processed transiently in memory during Stage 4 sanitization and discarded immediately; only `sanitizedContent` and `rawContentSha256` are persisted.

---

## 2. Complete Entity Catalog (31 Conceptual Entities vs. 19 MVP Implemented Models)

> **Scope Partition (`Phase 3B Correction`):** The engine retains the complete **31-entity conceptual architecture** below for long-term structural completeness, while **Phase 3B/3C implements strictly the 19 core assignment MVP entities** prioritizing provenance, exact `SourceOccurrence` citations, evidence spans, researcher review, research questions, insights, and the Evidence Log. The remaining 12 entities are formally **Deferred Beyond Assignment Submission**.

```
[Conceptual Model: 31 Normalized Entities | Assignment MVP Scope: 19 Models]
├── 1. Ingestion, Occurrences & Sources
│   ├── 01. Source                      [MVP — IMPLEMENT IN 3B]
│   ├── 02. SourceCollectionRun         [MVP — IMPLEMENT IN 3B]
│   ├── 03. SourceRecord                [MVP — IMPLEMENT IN 3B]
│   ├── 04. SourceOccurrence            [MVP — IMPLEMENT IN 3B]
│   └── 05. ConversationThread          [DEFERRED BEYOND SUBMISSION]
├── 2. Classification, Grounding & Multi-Label Taxonomy
│   ├── 06. EvidenceSpan                [MVP — IMPLEMENT IN 3B]
│   ├── 07. ClassificationDimension     [DEFERRED — Use TypeScript Taxonomy Registry]
│   ├── 08. ClassificationLabel         [DEFERRED — Use TypeScript Taxonomy Registry]
│   ├── 09. ClassificationVersion       [DEFERRED — String version code on AIClassification]
│   ├── 10. AIClassification            [MVP — IMPLEMENT IN 3B (aspectTagsJson)]
│   └── 11. RecordClassificationLabel   [DEFERRED — Stored as Zod-validated JSONB on AIClassification]
├── 3. Human Review & Benchmark Annotation
│   ├── 12. HumanReview                 [MVP — IMPLEMENT IN 3B]
│   └── 13. Annotation                  [DEFERRED — annotationsJson on GoldenSetRecord if needed]
├── 4. Multi-Dimensional Themes & Insights
│   ├── 14. ResearchTheme               [MVP — IMPLEMENT IN 3C (classificationTagsJson)]
│   ├── 15. ThemeClassification         [DEFERRED — Stored as Zod-validated JSONB on ResearchTheme]
│   ├── 16. ThemeVersion                [MVP — IMPLEMENT IN 3C]
│   ├── 17. ThemeEvidence               [MVP — IMPLEMENT IN 3C (Span + Exact SourceOccurrence FK)]
│   ├── 18. ResearchInsight             [MVP — IMPLEMENT IN 3C]
│   ├── 19. InsightTheme                [DEFERRED — themeVersionIds array on ResearchInsight]
│   └── 20. InsightEvidence             [MVP — IMPLEMENT IN 3C (Span + Exact SourceOccurrence FK)]
├── 5. Opportunities, Questions & Decisions
│   ├── 21. ProductOpportunity          [MVP — IMPLEMENT IN 3C]
│   ├── 22. OpportunityEvidence         [MVP — IMPLEMENT IN 3C (Span + Exact SourceOccurrence FK)]
│   ├── 23. ResearchInvestigation       [DEFERRED — Replaced by ResearchQuestion filtering]
│   ├── 24. ResearchQuestion            [MVP — IMPLEMENT IN 3C]
│   └── 25. ResearchDecision            [DEFERRED — Exported directly from Validated Insights/Opps]
├── 6. Evaluation & Evidence Log
│   ├── 26. GoldenSetRecord             [MVP — IMPLEMENT IN 3B/3D]
│   ├── 27. EvaluationRun               [MVP — IMPLEMENT IN 3B/3D]
│   ├── 28. EvaluationResult            [MVP — IMPLEMENT IN 3B/3D]
│   └── 29. AIInteractionLog            [MVP — IMPLEMENT IN 3B]
└── 7. Governance, Auth & Audit
    ├── 30. User (Multi-role DB Auth)   [DEFERRED — Read-only public demo + local/protected admin]
    └── 31. AuditEvent                  [DEFERRED — Covered by HumanReview, ThemeVersion & AIInteractionLog]
```

---

## 3. Entity Specifications

### Group 1: Ingestion, Occurrences & Sources

#### Entity 01: `Source`
- **Purpose:** Represents an external intake channel or primary research channel (e.g., Google Play Store India, Apple App Store India, Reddit, X/Twitter, MouthShut, Primary Target-User Interviews).
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `sourceKey: String (unique)`: e.g., `GOOGLE_PLAY`, `APP_STORE`, `REDDIT`, `TWITTER_X`, `PRIMARY_INTERVIEWS`, `SYNTHETIC_HARNESS`.
  - `name: String`: Display name.
  - `domain: String?`: Canonical domain (null for manual/offline interviews).
  - `attributionTier: Enum`: `FIRST_PARTY_ECOSYSTEM`, `THIRD_PARTY_DISTRIBUTION`, `THIRD_PARTY_COMMUNITY`, `UNRECOGNIZED_EXTERNAL`, `FIRST_PARTY_RESEARCH`.
  - `isPublic: Boolean`, `isActive: Boolean`.
  - `accessMethod: String`: `ITUNES_RSS`, `PUBLIC_HTML_FEED`, `RFC4180_CSV`, `MANUAL_RESEARCH_LOG`, `INTERNAL_TEST`.
- **Relationships:** `1:N` with `SourceCollectionRun`, `SourceOccurrence`, and `ConversationThread`.
- **Indexes:** `UNIQUE(sourceKey)`, `INDEX(attributionTier)`.

#### Entity 02: `SourceCollectionRun`
- **Purpose:** Audited record of a discrete collection batch, CSV import, or interview ingestion run.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `sourceId: String (FK -> Source.id)`
  - `startedAt: DateTime`, `completedAt: DateTime?`
  - `runStatus: Enum`: `RUNNING`, `SUCCESS`, `COMPLETED_EMPTY`, `PARTIAL_SUCCESS`, `FAILED_BOT_CHALLENGE`, `FAILED_HTTP_ERROR`, `FAILED_SYNTAX_ERROR`.
  - `recordsAttempted: Int`, `recordsAccepted: Int`, `recordsRejected: Int`, `analyticalDuplicateCount: Int`, `newOccurrenceCount: Int`.
  - `filterReasonCountsJson: String` (counts of `EXCL_*` codes).
  - `failureReason: String?`
  - `initiatedByUserId: String (FK -> User.id)`
- **Relationships:** `N:1` `Source`; `1:N` `SourceOccurrence`.
- **Indexes:** `INDEX(sourceId, startedAt)`, `INDEX(runStatus)`.

#### Entity 03: `SourceRecord` *(Canonical Analytical Text)*
- **Purpose:** Represents a canonical, PII-sanitized piece of text for analytical deduplication, classification, and span extraction. **Note:** Unsanitized raw PII text is never persisted; it is scrubbed transiently in memory during Stage 4 before saving `sanitizedContent`.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `contentHash: String`: Salted SHA-256 hash of normalized `sanitizedContent`. **Non-unique** (indexed) or paired with `isCanonicalRecord: Boolean` + `canonicalRecordId: String? (FK)` so syndicated texts link cleanly without discarding `SourceOccurrence` rows.
  - `rawContentSha256: String`: Integrity checksum of pre-sanitized capture (irreversible; proves capture consistency without storing raw PII).
  - `sanitizedContent: String`: PII-scrubbed, NFKC-normalized text on which all `EvidenceSpan` character offsets are computed.
  - `normalizedEnglishText: String?`: Optional translated/transliterated text (for Hinglish/Indic context), strictly kept separate from `sanitizedContent` so verbatim offsets remain exact.
  - `isDuplicate: Boolean` (true only if explicitly stored as analytical variant rather than consolidated onto `canonicalRecordId`; analytical queries filter `isDuplicate = false`).
  - `canonicalRecordId: String? (FK -> SourceRecord.id)`
  - `domainScope: Enum`: `URBAN_COMPANY_SPECIFIC` | `BROADER_HOME_SERVICES_CONTEXT` | `OUT_OF_SCOPE`.
  - `provenanceTier: Enum`: `VERIFIED_PUBLIC`, `UNVERIFIED_PUBLIC_CANDIDATE`, `GENUINE_INTERVIEW_NOTE`, `RECONSTRUCTED_EXAMPLE`, `SYNTHETIC_TEST_FIXTURE`.
  - `researcherVerificationStatus: Enum`: `UNREVIEWED`, `VERIFIED_BY_RESEARCHER`, `REJECTED_OFF_SCOPE`, `RESTRICTED_INSUFFICIENT_CONTEXT`, `NOT_APPLICABLE`.
  - `language: String`: `en`, `hi`, `hi-Latn`, `ta`, `te`, `other`.
  - `isExcludedFromAnalysis: Boolean`, `exclusionReason: String?`.
  - `consentRecorded: Boolean?`, `consentCapturedAt: DateTime?`, `researchProtocolVersion: String?` (for `GENUINE_INTERVIEW_NOTE` only—no signed consent PDFs stored).
  - `primaryResearchType: Enum?`: `DISCOVERY_INTERVIEW` (the 5–6 exploratory interviews) | `MVP_USABILITY_TEST` (the 3+ MVP usability tests) | `null` (for public/synthetic records). Strictly separates the two assignment deliverables.
  - `isTombstoned: Boolean`, `tombstonedAt: DateTime?`.
- **Relationships:** `1:N` `SourceOccurrence`, `1:N` `EvidenceSpan`, `1:N` `AIClassification`, `0:1` `GoldenSetRecord`.
- **Indexes:** `INDEX(contentHash)`, `INDEX(provenanceTier, domainScope, researcherVerificationStatus)`, `INDEX(isExcludedFromAnalysis)`.

#### Entity 04: `SourceOccurrence` *(New in Revision 1 — Per-Platform Provenance Preservation)*
- **Purpose:** Preserves **every distinct platform appearance** of feedback text—even when identical content is cross-posted or syndicated across multiple platforms or collected in multiple runs. Prevents `contentHash` deduplication from erasing URLs, publication dates, or source metadata.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `sourceRecordId: String (FK -> SourceRecord.id)`
  - `sourceId: String (FK -> Source.id)`
  - `collectionRunId: String (FK -> SourceCollectionRun.id)`
  - `threadId: String? (FK -> ConversationThread.id)`
  - `externalRecordId: String?`: Platform-native post/review ID (e.g., Play Store reviewId).
  - `sourceUrl: String?`: Direct permalink URL for this specific occurrence.
  - `authorPseudonym: String?`: Keyed HMAC-SHA256 pseudonym scoped strictly to `sourceId` (cross-platform author linking prohibited).
  - `publishedAt: DateTime?`: Original platform timestamp (null if unavailable; never fabricated).
  - `publicationDateStatus: Enum`: `EXACT_TIMESTAMP`, `DATE_ONLY`, `UNKNOWN_DATE`.
  - `collectedAt: DateTime`
  - `verificationStatus: Enum`: `VERIFIED`, `UNVERIFIED_CANDIDATE`, `FAILED_BOT_CHALLENGE`, `FAILED_HTTP_ERROR`, `FAILED_CONTENT_MISMATCH`, `NOT_APPLICABLE`.
  - `verificationMethod: Enum`: `AUTOMATED_FETCH`, `RESEARCHER_CONFIRMED`, `UNVERIFIED`.
  - `verifiedByUserId: String? (FK -> User.id)`, `verifiedAt: DateTime?`, `verificationNotes: String?`.
  - `platformMetadataJson: String`: Safe structured platform metadata (e.g., star rating if provided, app version, subreddit name; zero raw PII).
- **Relationships:** `N:1` `SourceRecord`, `N:1` `Source`, `N:1` `SourceCollectionRun`, `N:1` `ConversationThread`.
- **Constraints & Indexes:** `UNIQUE(sourceId, externalRecordId)` (when external ID exists), `INDEX(sourceRecordId)`, `INDEX(publishedAt)`, `INDEX(verificationStatus)`.

#### Entity 05: `ConversationThread`
- **Purpose:** Hybrid parent-child conversation container for threaded platforms (Reddit posts + comments, X threads, App Store review + developer reply) so reply context is preserved without merging distinct speakers.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `sourceId: String (FK -> Source.id)`
  - `threadKey: String (unique)`: Deterministic `${sourceKey}:${externalThreadId}`.
  - `externalThreadId: String`
  - `threadUrl: String?`
  - `threadTitle: String?`
  - `parentOccurrenceId: String?` (optional root occurrence pointer; avoids recursive SQL CTEs on SQLite).
  - `threadStartedAt: DateTime?`, `threadLastActivityAt: DateTime?`.
- **Relationships:** `N:1` `Source`, `1:N` `SourceOccurrence`.
- **Indexes:** `UNIQUE(threadKey)`, `INDEX(sourceId, externalThreadId)`.

---

### Group 2: Classification, Grounding & Multi-Label Taxonomy

#### Entity 06: `EvidenceSpan`
- **Purpose:** Anchors exact verbatim character substrings within `SourceRecord.sanitizedContent` that ground classifications, themes, insights, and opportunities.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `sourceRecordId: String (FK -> SourceRecord.id)`
  - `classificationId: String? (FK -> AIClassification.id)`
  - `startOffset: Int` (0-based inclusive index in `SourceRecord.sanitizedContent`)
  - `endOffset: Int` (0-based exclusive index)
  - `exactText: String` (asserted invariant: `sanitizedContent.slice(startOffset, endOffset) === exactText`)
  - `spanType: Enum`: `FRICTION`, `PRAISE`, `REPEAT_REPORTED`, `NON_RETURN_REPORTED`, `ALTERNATIVE_PROVIDER`, `WORKAROUND`, `UNMET_NEED`, `COUNTEREVIDENCE_CONTEXT`.
  - `spanIntegrityStatus: Enum`: `VERBATIM_MATCHED`, `OFFSET_MISMATCH_REJECTED`.
  - `claimSupportAuditStatus: Enum`: `UNAUDITED`, `HUMAN_SUPPORTED`, `OVERSTATED_INFERENCE`, `UNRELATED_QUOTE`.
  - `auditedByUserId: String? (FK -> User.id)`, `auditedAt: DateTime?`.
- **Relationships:** `N:1` `SourceRecord`, `N:1` `AIClassification`; `1:N` with `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and `RecordClassificationLabel`.
- **Indexes:** `INDEX(sourceRecordId)`, `INDEX(spanIntegrityStatus, claimSupportAuditStatus)`.

#### Entity 07: `ClassificationDimension`
- **Purpose:** Defines each analytical taxonomy axis: `SERVICE_CATEGORY`, `JOURNEY_STAGE`, `FRICTION_CATEGORY`, `ASPECT_SENTIMENT`, `CUSTOMER_RELATIONSHIP`, `REPORTED_REPEAT_BEHAVIOR`, `DOMAIN_SCOPE`.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `dimensionKey: String (unique)`, `displayName: String`, `description: String`, `isMultiSelect: Boolean`, `isRequired: Boolean`, `status: Enum (ACTIVE | DEPRECATED)`.

#### Entity 08: `ClassificationLabel`
- **Purpose:** Discrete taxonomy value inside a `ClassificationDimension`. Includes the 7 mandatory `CUSTOMER_RELATIONSHIP` labels, 7 `REPORTED_REPEAT_BEHAVIOR` labels, 6 categorical aspect-sentiment labels (`POSITIVE`, `NEGATIVE`, `NEUTRAL`, `MIXED`, `NOT_EXPRESSED`, `UNCLEAR`), service categories, journey stages, and friction codes.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `dimensionId: String (FK -> ClassificationDimension.id)`, `labelKey: String`, `displayName: String`, `definition: String`, `inclusionCriteria: String`, `exclusionCriteria: String`, `status: Enum`.
- **Indexes:** `UNIQUE(dimensionId, labelKey)`.

#### Entity 09: `ClassificationVersion`
- **Purpose:** Immutable snapshot of taxonomy schema, rules, and prompt template so historical classifications remain interpretable even if taxonomy evolves.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `versionCode: String (unique)`, `schemaSnapshotJson: String`, `promptTemplateText: String`, `modelIdentifier: String`, `isActive: Boolean`, `activatedAt: DateTime`, `deprecatedAt: DateTime?`.

#### Entity 10: `AIClassification`
- **Purpose:** Stores execution metadata and single-valued epistemic classifications for a `SourceRecord`, while multi-label tags bind via `RecordClassificationLabel`.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `sourceRecordId: String (FK -> SourceRecord.id)`
  - `classificationVersionId: String (FK -> ClassificationVersion.id)`
  - `classificationSource: Enum`: `AI_CANDIDATE` (Gemini 2.5 Flash) | `DETERMINISTIC_FALLBACK` (rule-based fallback—never represented as AI/human quality).
  - `modelIdentifier: String`: e.g., `gemini-2.5-flash` or `regex-fallback-v1`.
  - `customerRelationshipType: Enum`: `CONFIRMED_UC_CUSTOMER`, `UC_APP_OR_BRAND_MENTION_ONLY`, `UC_SERVICE_EXPERIENCE_REPORTED`, `GENERAL_HOME_SERVICES_EXPERIENCE`, `COMPETITOR_OR_LOCAL_PROVIDER_EXPERIENCE`, `SERVICE_PROFESSIONAL_OR_PARTNER_EXPERIENCE`, `UNCLEAR_RELATIONSHIP`.
  - `reportedRepeatBehavior: Enum`: `REPEAT_BOOKING_EXPLICITLY_REPORTED`, `EXPLICIT_NON_RETURN_REPORTED`, `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`, `SUBSEQUENT_NEED_REPORTED_PROVIDER_UNKNOWN`, `NO_SUBSEQUENT_NEED_REPORTED`, `NO_REPEAT_INFORMATION`, `AMBIGUOUS_BEHAVIOR`.
  - `epistemicClaimBasis: Enum`: `DIRECT_OBSERVATION`, `AI_INTERPRETATION`, `UNKNOWN`.
  - `confidenceScore: Float?` (uncalibrated heuristic signal; null for deterministic fallback).
  - `uncertaintyFlag: Enum`: `NONE`, `INSUFFICIENT_EVIDENCE`, `CONTRADICTORY_EVIDENCE`, `AMBIGUOUS_TIMELINE`, `FALLBACK_DEGRADED`.
  - `rawOutputJson: String`
  - `reviewStatus: Enum`: `UNREVIEWED_CANDIDATE`, `REQUIRES_HUMAN_REVIEW`, `HUMAN_APPROVED`, `HUMAN_REVISED`, `REJECTED`.
- **Relationships:** `N:1` `SourceRecord`, `ClassificationVersion`; `1:N` `RecordClassificationLabel`, `EvidenceSpan`, `HumanReview`.
- **Indexes:** `INDEX(sourceRecordId, reviewStatus)`, `INDEX(classificationSource)`, `INDEX(customerRelationshipType, reportedRepeatBehavior)`.

#### Entity 11: `RecordClassificationLabel` *(New in Revision 1 — Multi-Label Record Tagging)*
- **Purpose:** Normalized many-to-many junction enabling multiple categories, journey stages, friction tags, and aspect-level sentiments per `AIClassification`, optionally anchored to a specific `EvidenceSpan`.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `classificationId: String (FK -> AIClassification.id)`
  - `labelId: String (FK -> ClassificationLabel.id)`
  - `evidenceSpanId: String? (FK -> EvidenceSpan.id)` (required for friction/aspect claims)
  - `aspectSentiment: Enum?`: `POSITIVE`, `NEGATIVE`, `NEUTRAL`, `MIXED`, `NOT_EXPRESSED`, `UNCLEAR`.
  - `assignedBy: Enum`: `AI_CANDIDATE`, `DETERMINISTIC_FALLBACK`, `HUMAN_REVIEWER`.
  - `isActive: Boolean` (set `false` if overridden by human review, preserving audit history).
- **Constraints:** `INDEX(classificationId, labelId)`, `INDEX(labelId)`.

---

### Group 3: Human Review & Benchmark Annotation

#### Entity 12: `HumanReview`
- **Purpose:** Auditable human review event inspecting, validating, overriding, or rejecting an `AIClassification` or fallback output.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `classificationId: String (FK)`, `reviewerUserId: String (FK -> User.id)`, `reviewOutcome: Enum (APPROVED_AS_IS | REVISED_WITH_CORRECTIONS | REJECTED_OVERREACH | FLAGGED_UNCERTAIN)`, `priorStateJson: String`, `correctedStateJson: String?`, `rationale: String`, `reviewedAt: DateTime`.

#### Entity 13: `Annotation`
- **Purpose:** Independent human annotation on a `GoldenSetRecord` (genuine public evaluation set only). Never fabricated.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `goldenRecordId: String (FK -> GoldenSetRecord.id)`, `annotatorUserId: String (FK -> User.id)`, `annotatorRole: Enum (PRIMARY_ANNOTATOR | SECONDARY_INDEPENDENT_ANNOTATOR | ADJUDICATOR)`, `labelsJson: String`, `evidenceSpansJson: String`, `customerRelationshipType: String`, `reportedRepeatBehavior: String`, `notes: String?`, `createdAt: DateTime`.
- **Constraints:** `UNIQUE(goldenRecordId, annotatorUserId)`.

---

### Group 4: Multi-Dimensional Themes & Insights

#### Entity 14: `ResearchTheme`
- **Purpose:** Dynamic qualitative friction or need pattern organized across multi-dimensional taxonomy tags.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `themeKey: String (unique)`: e.g., `TH-UC-01`.
  - `title: String`
  - `researchLane: Enum`: `EXPLORATORY_DISCOVERY` | `VALIDATED_RESEARCH`.
  - `domainScope: Enum`: `URBAN_COMPANY_SPECIFIC` | `BROADER_HOME_SERVICES_CONTEXT`.
  - `lifecycleState: Enum`: `CANDIDATE` | `UNDER_REVIEW` | `VALIDATED` | `REJECTED` | `SPLIT_RETIRED` | `MERGED_RETIRED` | `RETIRED`.
  - `currentVersionNumber: Int`
  - `dominantDisplayCategory: String?`: **Optional, non-authoritative cached display hint** only. Authoritative multi-label categorization lives in `ThemeClassification`.
  - `dominantDisplayStage: String?`: **Optional cached display hint** only.
  - `repeatBlockerSeverity: Int` (1–5)
  - `curatedByUserId: String? (FK -> User.id)`
- **Relationships:** `1:N` `ThemeClassification`, `1:N` `ThemeVersion`, `M:N` `ResearchInsight` (via `InsightTheme`).
- **Indexes:** `UNIQUE(themeKey)`, `INDEX(researchLane, lifecycleState, domainScope)`.

#### Entity 15: `ThemeClassification` *(New in Revision 1 — Multi-Dimensional Theme Tagging)*
- **Purpose:** Connects `ResearchTheme` (pinned optionally to `themeVersionId`) to multi-dimensional `ClassificationLabel` records (multiple service categories, multiple journey stages, multiple friction dimensions), keeping themes 100% aligned with ADR-03 multi-label classification.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `themeId: String (FK -> ResearchTheme.id)`, `themeVersionId: String (FK -> ThemeVersion.id)`, `labelId: String (FK -> ClassificationLabel.id)`, `isPrimaryDisplay: Boolean`, `createdAt: DateTime`.
- **Constraints:** `UNIQUE(themeVersionId, labelId)`.

#### Entity 16: `ThemeVersion`
- **Purpose:** Immutable versioned history preserving every theme mutation (`CREATION`, `ACCEPTANCE`, `REJECTION`, `RENAME`, `DEFINITION_UPDATE`, `MERGE`, `SPLIT`, `RETIREMENT`), actor, timestamp, rationale, and taxonomy baseline.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `themeId: String (FK -> ResearchTheme.id)`
  - `versionNumber: Int`
  - `titleSnapshot: String`, `definitionSnapshot: String`
  - `changeType: Enum`: `CREATION`, `ACCEPTANCE`, `REJECTION`, `RENAME`, `DEFINITION_UPDATE`, `MERGE`, `SPLIT`, `RETIREMENT`.
  - `previousVersionId: String? (FK -> ThemeVersion.id)`
  - `predecessorThemeIdsJson: String` (captures source themes on merge/split)
  - `successorThemeIdsJson: String` (captures child/target themes on split/merge)
  - `taxonomyVersionId: String (FK -> ClassificationVersion.id)`
  - `changedByUserId: String (FK -> User.id)`
  - `changeRationale: String`
  - `createdAt: DateTime`, `retiredAt: DateTime?`.
- **Relationships:** `1:N` `ThemeEvidence`, `1:N` `ThemeClassification`, `1:N` `InsightTheme`.
- **Constraints:** `UNIQUE(themeId, versionNumber)`.

#### Entity 17: `ThemeEvidence` *(Span + Exact Occurrence Anchored)*
- **Purpose:** Grounds a specific `ThemeVersion` directly in a claim-level `EvidenceSpan` AND resolves unambiguously to the exact human-verified **`SourceOccurrence`** (`platform`, original `sourceUrl`, `externalRecordId`), even when identical text exists on multiple platforms.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `themeVersionId: String (FK -> ThemeVersion.id)`
  - `evidenceSpanId: String (FK -> EvidenceSpan.id)` *(Mandatory span link)*
  - `sourceOccurrenceId: String (FK -> SourceOccurrence.id)` *(Mandatory exact occurrence link; validated such that `sourceOccurrence.sourceRecordId === evidenceSpan.sourceRecordId` AND `sourceOccurrence.verificationStatus === 'VERIFIED'` for Validated lane)*
  - `evidenceDirection: Enum`: `SUPPORTS_THEME` | `CONTRADICTS_THEME` | `CONTEXTUAL_ONLY`.
  - `isRepresentative: Boolean`
  - `claimSupportVerified: Boolean` (Human confirmation that span justifies theme)
  - `relevanceNote: String`
  - `addedByActor: String`, `addedAt: DateTime`.
- **Constraints:** `UNIQUE(themeVersionId, evidenceSpanId, sourceOccurrenceId)`.

#### Entity 18: `ResearchInsight`
- **Purpose:** Synthesizes qualitative insights from validated themes while maintaining strict boundaries between direct observation, AI interpretation, researcher interpretation, and unknowns.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `insightCode: String (unique)`
  - `title: String`
  - `researchLane: Enum`: `EXPLORATORY_DISCOVERY` | `VALIDATED_RESEARCH`.
  - `directObservationSummary: String`
  - `aiInterpretationSummary: String?`
  - `researcherInterpretation: String`
  - `unknownsAndLimitations: String`
  - `status: Enum`: `DRAFT`, `UNDER_REVIEW`, `VALIDATED`, `SUPERSEDED`.
- **Relationships:** `1:N` `InsightTheme`, `1:N` `InsightEvidence`, `1:N` `ProductOpportunity`.

#### Entity 19: `InsightTheme` *(New in Revision 1 — ThemeVersion to Insight Lineage)*
- **Purpose:** Bridges `ResearchInsight` to the exact `ThemeVersion`(s) it was synthesized from, preserving historical auditability even if a theme later splits, renames, or retires.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `insightId: String (FK -> ResearchInsight.id)`, `themeVersionId: String (FK -> ThemeVersion.id)`, `contributionRole: Enum (PRIMARY_DRIVER | SECONDARY_FACTOR | COUNTER_PERSPECTIVE)`.
- **Constraints:** `UNIQUE(insightId, themeVersionId)`.

#### Entity 20: `InsightEvidence` *(Span + Exact Occurrence Anchored)*
- **Purpose:** Links `ResearchInsight` directly to a claim-level `EvidenceSpan` and the exact verified **`SourceOccurrence`** (original platform and URL), guaranteeing reproducible provenance under deduplication.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `insightId: String (FK)`, `evidenceSpanId: String (FK)`, `sourceOccurrenceId: String (FK -> SourceOccurrence.id)`, `evidenceRole: Enum (SUPPORTING_EVIDENCE | COUNTER_EVIDENCE | CONTEXTUAL_EVIDENCE)`, `epistemicClaimBasis: Enum (DIRECT_OBSERVATION | AI_INTERPRETATION | RESEARCHER_INTERPRETATION)`, `reasoning: String`, `linkedAt: DateTime`.
- **Constraints:** `UNIQUE(insightId, evidenceSpanId, sourceOccurrenceId)`.

---

### Group 5: Opportunities, Investigations & Decisions

#### Entity 21: `ProductOpportunity`
- **Purpose:** Candidate or validated customer-side digital product opportunity targeting 90-day repeat barriers without discounts or partner-supply changes.
- **Primary Key:** `id: String (cuid)`
- **Key Fields:**
  - `opportunityCode: String (unique)`
  - `insightId: String (FK -> ResearchInsight.id)`
  - `title: String`, `problemStatement: String`, `proposedSolution: String`
  - `targetCohortScope: String`, `constraintsVerifiedZeroCost: Boolean`, `noDiscountNoPartnerSupplyChange: Boolean`.
  - **Preserved 5-Factor Prioritization Fields (1.0–5.0):**
    - `severityScore: Float` *(Weight 25%)*
    - `evidenceStrengthScore: Float` *(Weight 25%)*
    - `potentialRepeatImpactScore: Float` *(Weight 20%)*
    - `customerAddressabilityScore: Float` *(Weight 15%)*
    - `assignmentFeasibilityScore: Float` *(Weight 15%)*
    - `calculatedPriorityScore: Float`
  - `pmOverrideScore: Float?`, `pmOverrideRationale: String?`
  - `status: Enum`: `PROVISIONAL_CONCEPT`, `RESEARCHER_REVIEWED`, `VALIDATED_PRIORITY`, `MVP_TESTED`, `DEFERRED`, `REJECTED`.

#### Entity 22: `OpportunityEvidence` *(Span + Exact Occurrence Anchored)*
- **Purpose:** Connects `ProductOpportunity` directly to claim-level `EvidenceSpan` instances and their exact verified **`SourceOccurrence`** (platform + URL, or specific `MVP_USABILITY_TEST` session occurrence).
- **Primary Key:** `id: String (cuid)`
- **Key Fields:** `opportunityId: String (FK)`, `evidenceSpanId: String (FK)`, `sourceOccurrenceId: String (FK -> SourceOccurrence.id)`, `evidenceRole: Enum`, `relevanceRationale: String`, `linkedAt: DateTime`.
- **Constraints:** `UNIQUE(opportunityId, evidenceSpanId, sourceOccurrenceId)`.

#### Entities 23–25: `ResearchInvestigation`, `ResearchQuestion`, `ResearchDecision`
- **`ResearchInvestigation`:** Tracks investigation workspaces (`id`, `slug (unique)`, `title`, `hypothesis`, `leadResearcherUserId (FK)`, `status`). Linked to `ResearchQuestion` and `ResearchDecision`.
- **`ResearchQuestion`:** Hierarchical question/subquestion (`id`, `investigationId (FK)`, `parentQuestionId? (FK)`, `questionText`, `evidenceStatus: Enum (UNINVESTIGATED | SUFFICIENT_EVIDENCE_FOUND | INSUFFICIENT_EVIDENCE | DISCONFIRMED)`).
- **`ResearchDecision`:** Immutable formal PM decision (`id`, `investigationId (FK)`, `decisionTitle`, `conclusionSummary`, `isDefensibleConclusion: Boolean`, `evidenceDenominator: Int`, `counterEvidenceCount: Int`, `limitationsAccepted: String`, `authorizedByUserId (FK -> User.id)`, `decidedAt: DateTime`).

---

### Group 6: Evaluation & Evidence Log

#### Entities 26–29: `GoldenSetRecord`, `EvaluationRun`, `EvaluationResult`, `AIInteractionLog`
- **`GoldenSetRecord`:** Links strictly to verified genuine public records (`sourceRecord.provenanceTier = 'VERIFIED_PUBLIC'`). Synthetic fixtures (`SYN-01`..`SYN-20`) are prohibited here. Stores `expectedRelationshipType`, `expectedRepeatBehavior`, `consensusLabelsJson`, `consensusSpansJson`, `difficultyTier`, `singleAnnotatorFlag: Boolean`, `adjudicationNotes`.
- **`EvaluationRun`:** Segregated by `datasetScope: Enum (GENUINE_PUBLIC_GOLD_SET | SYNTHETIC_FIXTURE_SMOKE_TEST)`. Stores `totalEvaluatedRecords`, `perClassCountsJson`, `confusionMatrixJson`, `spanIntegrityRate: Float`, `humanAuditedClaimSupportRate: Float?`, `macroF1: Float?`, `interAnnotatorAgreementKappa: Float?`, `sampleLimitationNotes: String`.
- **`EvaluationResult`:** Granular record evaluation (`evaluationRunId`, `goldenRecordId`, `dimensionKey`, `expectedLabel`, `predictedLabel`, `classificationAgreementPassed`, `spanIntegrityPassed`, `claimSupportAuditOutcome`, `isMeaningfulError`).
- **`AIInteractionLog`:** Append-only AI & fallback execution log (`id`, `sourceRecordId?`, `modelUsed`, `classificationSource`, `promptVersion`, `sanitizedPromptPayload`, `rawResponsePayload`, `citedEvidenceSpanIdsJson`, `humanReviewStatus`, `executionTimeMs`, `httpStatus`, `errorMessage`, `createdAt`).

---

### Group 7: Governance, Auth & Audit

#### Entities 30–31: `User`, `AuditEvent`
- **`User`:** Authenticated system accounts (`id`, `email (unique)`, `name`, `role: Enum (PUBLIC_DEMO_VIEWER | RESEARCHER_REVIEWER | SYSTEM_ADMIN)`, `authProviderId`, `isActive`).
- **`AuditEvent`:** Append-only governance log (`id`, `eventType`, `entityType`, `entityId`, `actorUserId (FK)`, `priorStateJson`, `newStateJson`, `rationale`, `createdAt`).

---

## 4. Analytical Counting & Integrity Invariants

1. **Deduplication Safe Counting:** Aggregating record volume on a theme or insight MUST count `DISTINCT EvidenceSpan.sourceRecordId` where `SourceRecord.isDuplicate = false`, NEVER inflating totals via multiple `SourceOccurrence` copies or multiple spans from the same record.
2. **Tier Segregation:** Empirical calculations and validated research endpoints MUST filter `SourceRecord.provenanceTier IN ('VERIFIED_PUBLIC', 'GENUINE_INTERVIEW_NOTE')`.
3. **Domain Scope Segregation:** Urban Company friction metrics MUST filter `SourceRecord.domainScope = 'URBAN_COMPANY_SPECIFIC'`. Contextual records contribute explanatory context only.
4. **No Cross-Platform Author Joins:** Queries grouping by `SourceOccurrence.authorPseudonym` MUST always include `AND sourceId = ?`.
