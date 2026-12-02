# PHASE 3A — NORMALIZED DOMAIN MODEL SPECIFICATION
## Urban Company Consumer Growth AI Discovery Engine
**Document ID:** `UC-MODEL-3A-002`  
**Version:** 1.0.0 (Specification Phase)  
**Status:** DRAFT SPECIFICATION (Strictly Read-Only / Zero Code Changes)  
**Authors:** Data Architect, Principal Product Engineer, AI Systems Architect  
**Baseline Git Commit:** `a3a459e`

---

## 1. Domain Modeling Philosophy & Principles

The Urban Company AI Discovery Engine domain model is designed around four foundational principles:
1. **Epistemic Traceability:** Every validated theme, insight, or opportunity must resolve downward through explicit relational foreign keys to exact character evidence spans anchored in immutable source records.
2. **Conversation Context Preservation:** The schema utilizes a hybrid parent-child conversation model. Individual comments or reviews (`SourceRecord`) are linked to their overarching discussion container (`ConversationThread`) to retain conversational context without creating ambiguous record boundaries.
3. **Dual-Lane Research Separation:** The model strictly isolates exploratory AI inferences from validated PM research findings through explicit status flags, researcher attribution, and promotion approval chains.
4. **Historical Immutability & Versioning:** Research themes, classification taxonomies, and PM decision records are versioned. Once an insight or decision record is locked, historical reports remain 100% reproducible regardless of future taxonomy refinements.

---

## 2. Complete Entity Catalog (27 Normalized Entities)

```
[Domain Model Entity Hierarchy]
├── 1. Ingestion & Sources
│   ├── 1. Source
│   ├── 2. SourceCollectionRun
│   ├── 3. ConversationThread (ParentRecord)
│   └── 4. SourceRecord (FeedbackRecord)
├── 2. Classification & Evidence Spans
│   ├── 5. EvidenceSpan
│   ├── 6. AIClassification
│   ├── 7. ClassificationDimension
│   ├── 8. ClassificationLabel
│   └── 9. ClassificationVersion
├── 3. Human Review & Annotation
│   ├── 10. HumanReview
│   └── 11. Annotation
├── 4. Research Themes & Insights
│   ├── 12. ResearchTheme
│   ├── 13. ThemeVersion
│   ├── 14. ThemeEvidence
│   ├── 15. ResearchInsight
│   └── 16. InsightEvidence
├── 5. Opportunities & Decisions
│   ├── 17. ProductOpportunity
│   ├── 18. OpportunityEvidence
│   ├── 19. ResearchInvestigation
│   ├── 20. ResearchQuestion
│   └── 21. ResearchDecision
├── 6. Continuous Evaluation & Evidence Logging
│   ├── 22. GoldenSetRecord
│   ├── 23. EvaluationRun
│   ├── 24. EvaluationResult
│   └── 25. AIInteractionLog
└── 7. Governance, Privacy & Security
    ├── 26. User / AccessControl
    └── 27. AuditEvent
```

---

### Entity 1: `Source`
- **Purpose:** Represents an audited external channel or intake platform from which customer feedback is gathered (e.g. Apple App Store India, Google Play Store India, Reddit r/india, Consumer Complaints Forum, Manual Interview Ingestion).
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `code: String (unique)`: Enum-like identifier (`APPLE_APP_STORE`, `GOOGLE_PLAY`, `REDDIT`, `TWITTER_X`, `YOUTUBE`, `PRIMARY_INTERVIEWS`).
  - `name: String`: Human-readable title (`"Apple App Store — Urban Company Customer App"`).
  - `domain: String`: Canonical domain (`"apps.apple.com"`).
  - `attributionTier: Enum`: `FIRST_PARTY_ECOSYSTEM`, `THIRD_PARTY_DISTRIBUTION`, `THIRD_PARTY_COMMUNITY`, `UNRECOGNIZED_EXTERNAL`.
  - `isPublic: Boolean`: Whether records from this source represent public discussions.
  - `accessMethod: String`: Protocol (`ITUNES_RSS`, `PUBLIC_HTML_FEED`, `RFC4180_CSV`, `MANUAL_AUDIT`).
  - `rateLimitRpm: Int`: Safe crawling/fetch limit.
- **Relationships:** One-to-many with `SourceCollectionRun`, `ConversationThread`, and `SourceRecord`.
- **Lifecycle / Status:** `ACTIVE`, `PAUSED`, `DEPRECATED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(code)`, `UNIQUE(domain)`, `INDEX(attributionTier)`.

---

### Entity 2: `SourceCollectionRun`
- **Purpose:** Represents a discrete, time-bounded execution of an automated fetcher or a batch file upload, capturing audit telemetry, ingested counts, and error states.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `sourceId: String (FK)`: Linked `Source`.
  - `startedAt: DateTime`, `completedAt: DateTime?`.
  - `recordsAttempted: Int`, `recordsAccepted: Int`, `recordsRejected: Int`, `duplicateCount: Int`.
  - `status: Enum`: `RUNNING`, `SUCCESS`, `PARTIAL_SUCCESS`, `FAILED_BOT_CHALLENGE`, `FAILED_NETWORK_TIMEOUT`, `FAILED_SYNTAX_ERROR`.
  - `executionNotes: String?`: Diagnostic metadata, HTTP status codes, or bot challenge signatures encountered.
  - `initiatedByUserId: String (FK)`: Audit attribution.
- **Relationships:** Many-to-one with `Source`, one-to-many with `SourceRecord`.
- **Lifecycle / Status:** `RUNNING` $\rightarrow$ `SUCCESS` | `FAILED_*`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(sourceId, startedAt)`, `INDEX(status)`.

---

### Entity 3: `ConversationThread` (`ParentRecord`)
- **Purpose:** Represents the parent conversational container (e.g. an App Store review topic, a Reddit post thread, a public X thread, or an interview transcript) preserving contextual dialogue and metadata.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `sourceId: String (FK)`: Originating source.
  - `externalThreadId: String?`: Upstream platform ID (e.g. Reddit submission ID `t3_abc123`).
  - `threadTitle: String?`: Post or thread title.
  - `threadUrl: String`: Canonical HTTPS permalink.
  - `publishedAt: DateTime?`: Original thread publication timestamp.
  - `authorPseudonym: String?`: Source-scoped pseudonymous author handle.
  - `rawMetadataJson: String`: Safe platform-specific thread metadata.
- **Relationships:** Many-to-one with `Source`, one-to-many with `SourceRecord`.
- **Lifecycle / Status:** `ACTIVE`, `ARCHIVED`, `FLAGGED_TAKEDOWN`.
- **Sensitive Information:** Contains pseudonymous public handles; sanitized by PII filter.
- **Constraints & Indexes:** `INDEX(sourceId, externalThreadId)`, `INDEX(publishedAt)`.

---

### Entity 4: `SourceRecord` (`FeedbackRecord`)
- **Purpose:** The fundamental unit of evidence in the engine. Represents an individual customer review, comment, public post, or primary field interview note.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `threadId: String? (FK)`: Parent `ConversationThread`.
  - `collectionRunId: String (FK)`: Ingestion run.
  - `originalText: String`: Unmodified customer text (strictly preserved for concordance).
  - `sanitizedText: String`: PII-stripped text used for AI inference and UI display.
  - `sourceUrl: String?`: Direct permalink to the specific post or comment.
  - `sourceType: Enum`: `APP_STORE`, `PLAY_STORE`, `REDDIT`, `TWITTER_X`, `YOUTUBE`, `CONSUMER_FORUM`, `INTERVIEW_NOTE`.
  - `provenanceTier: Enum`: `VERIFIED_PUBLIC`, `UNVERIFIED_PUBLIC_CANDIDATE`, `RECONSTRUCTED_EXAMPLE`, `SYNTHETIC_TEST_FIXTURE`, `GENUINE_INTERVIEW_NOTE`.
  - `verificationStatus: Enum`: `VERIFIED`, `UNVERIFIED_CANDIDATE`, `FAILED_BOT_CHALLENGE`, `FAILED_HTTP_ERROR`, `FAILED_CONTENT_MISMATCH`, `NOT_APPLICABLE`.
  - `publishedAt: DateTime?`: Original publication timestamp (distinguishing historical age bands: 0–6m, 7–12m, 13–24m).
  - `contentHash: String`: Salted SHA-256 hash of `sanitizedText` for deduplication.
  - `isDuplicate: Boolean`, `duplicateOfId: String? (FK)`.
  - `isFlaggedIrrelevant: Boolean`, `irrelevanceReason: String?`.
  - `language: String`: Detected language code (`en`, `hi`, `hi-Latn` [Hinglish], `ta`, `te`).
- **Relationships:** Many-to-one with `ConversationThread`, one-to-many with `EvidenceSpan`, `AIClassification`, `ThemeEvidence`.
- **Lifecycle / Status:** `INGESTED` $\rightarrow$ `SANITIZED` $\rightarrow$ `CLASSIFIED` $\rightarrow$ `RESEARCHER_REVIEWED`.
- **Sensitive Information:** High risk before sanitization; raw text is access-restricted.
- **Constraints & Indexes:** `UNIQUE(contentHash)`, `INDEX(provenanceTier, verificationStatus)`, `INDEX(publishedAt)`.

---

### Entity 5: `EvidenceSpan`
- **Purpose:** Captures an exact verbatim character substring within `SourceRecord.originalText` that directly anchors an AI-extracted claim, tag, or sentiment.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `sourceRecordId: String (FK)`: Target record.
  - `classificationId: String? (FK)`: Associated classification.
  - `exactQuote: String`: Verbatim substring quoted from `originalText`.
  - `characterStart: Int`: 0-based character index in `originalText`.
  - `characterEnd: Int`: 0-based end character index.
  - `tagCategory: String`: Operational tag grounded by this span (`PRICING_TRANSPARENCY`, `TECHNICIAN_PUNCTUALITY`, `REPEAT_INTENT`).
  - `concordanceStatus: Enum`: `VERBATIM_ANCHORED`, `PARTIAL_OVERLAP`, `UNANCHORED_HALLUCINATION`.
- **Relationships:** Many-to-one with `SourceRecord` and `AIClassification`.
- **Lifecycle / Status:** Evaluated during extraction; immutable once validated.
- **Sensitive Information:** Redacted if quotes contain residual names or addresses.
- **Constraints & Indexes:** `INDEX(sourceRecordId, tagCategory)`.

---

### Entity 6: `AIClassification`
- **Purpose:** Stores the multi-dimensional, multi-label structured output generated by Gemini 2.5 Flash for a specific `SourceRecord`.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `sourceRecordId: String (FK)`: Target record.
  - `classificationVersionId: String (FK)`: Taxonomy version.
  - `modelIdentifier: String`: Model name (`gemini-2.5-flash`).
  - `promptVersion: String`: Semantic prompt identifier (`v2.1.0-urban-company`).
  - `lifecycleStage: Enum`: `SEARCH_DISCOVERY`, `BOOKING_INTENT`, `FULFILLMENT_EXPERIENCE`, `REPEAT_RETENTION`, `CHURN_DROP`, `UNSPECIFIED_OR_AMBIGUOUS`.
  - `serviceCategory: Enum`: `AC_APPLIANCE_REPAIR`, `SALON_AT_HOME`, `HOME_CLEANING`, `HANDYMAN_REPAIR`, `MULTI_CATEGORY`, `OTHER_OR_UNSPECIFIED`.
  - `bookingOutcome: Enum`: `COMPLETED_SATISFIED`, `COMPLETED_DISSATISFIED`, `CANCELLED_BY_CUSTOMER`, `CANCELLED_BY_PARTNER`, `RESCHEDULED`, `UNKNOWN`.
  - `repeatIntentExplicit: Enum`: `EXPLICIT_REPEAT_CONFIRMED`, `EXPLICIT_REFUSAL_TO_REBOOK`, `CONDITIONAL_REBOOK_WILLINGNESS`, `NOT_EXPRESSED`.
  - `confidenceSignal: Float`: Model-generated confidence score (0.0 to 1.0; uncalibrated).
  - `uncertaintyReason: String?`: Model rationale when ambiguous.
  - `structuredOutputJson: String`: Full raw JSON response from model.
- **Relationships:** Many-to-one with `SourceRecord`, one-to-many with `EvidenceSpan`, `HumanReview`.
- **Lifecycle / Status:** `AI_GENERATED` $\rightarrow$ `REVIEW_PENDING` $\rightarrow$ `HUMAN_APPROVED` | `HUMAN_REVISED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(sourceRecordId, lifecycleStage)`, `INDEX(serviceCategory, repeatIntentExplicit)`.

---

### Entity 7: `ClassificationDimension`
- **Purpose:** Defines an overarching analytical classification dimension (e.g. Journey Stage, Service Category, Aspect Sentiment, Customer Behavior).
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `code: String (unique)`: e.g. `JOURNEY_STAGE`, `SERVICE_CATEGORY`, `ASPECT_SENTIMENT`, `DECISION_FACTOR`.
  - `name: String`: Human-readable label.
  - `description: String`: Guidance for human annotators and AI prompts.
  - `isMultiLabel: Boolean`: Whether multiple labels can be assigned simultaneously.
  - `isRequired: Boolean`: Whether model must output a value or default to `UNKNOWN`.
- **Relationships:** One-to-many with `ClassificationLabel`.
- **Lifecycle / Status:** `ACTIVE`, `DEPRECATED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(code)`.

---

### Entity 8: `ClassificationLabel`
- **Purpose:** A discrete, validated category value within a `ClassificationDimension` (e.g. `AC_APPLIANCE_REPAIR` within `SERVICE_CATEGORY`).
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `dimensionId: String (FK)`: Parent dimension.
  - `labelCode: String`: e.g. `PRICING_OPAQUE`, `TECHNICIAN_SKILLED`, `TIME_SLOT_DELAY`.
  - `displayName: String`: UI label.
  - `definition: String`: Operational definition.
  - `inclusionCriteria: String`, `exclusionCriteria: String`.
- **Relationships:** Many-to-one with `ClassificationDimension`.
- **Lifecycle / Status:** `ACTIVE`, `DEPRECATED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(dimensionId, labelCode)`.

---

### Entity 9: `ClassificationVersion`
- **Purpose:** Tracks versioned snapshots of the complete classification taxonomy used by prompts and validation logic, guaranteeing historical reproducibility.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `versionCode: String (unique)`: e.g. `v1.0.0`, `v1.1.0`.
  - `schemaSnapshotJson: String`: Full serialized JSON schema of all dimensions and labels.
  - `promptTemplate: String`: Text of the system prompt associated with this version.
  - `activatedAt: DateTime`, `deprecatedAt: DateTime?`.
- **Relationships:** One-to-many with `AIClassification`.
- **Lifecycle / Status:** `DRAFT` $\rightarrow$ `ACTIVE` $\rightarrow$ `DEPRECATED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(versionCode)`.

---

### Entity 10: `HumanReview`
- **Purpose:** Captures human researcher validation, revision, or rejection of an `AIClassification`, creating an auditable human-in-the-loop trail.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `classificationId: String (FK)`: Audited AI classification.
  - `reviewerUserId: String (FK)`: Researcher ID.
  - `reviewOutcome: Enum`: `APPROVED_AS_IS`, `REVISED_WITH_CORRECTIONS`, `REJECTED_AS_HALLUCINATION`, `FLAGGED_UNCERTAIN`.
  - `correctedFieldsJson: String?`: Overridden fields and values.
  - `correctionRationale: String?`: Qualitative explanation of why the AI made an error.
  - `reviewedAt: DateTime`.
- **Relationships:** Many-to-one with `AIClassification` and `User`.
- **Lifecycle / Status:** Immutable audit record once submitted.
- **Sensitive Information:** Contains researcher ID.
- **Constraints & Indexes:** `INDEX(classificationId, reviewOutcome)`.

---

### Entity 11: `Annotation`
- **Purpose:** High-precision manual tagging performed on evaluation datasets (`GoldenSetRecord`) by independent human annotators for inter-annotator agreement scoring.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `goldenRecordId: String (FK)`: Evaluated record.
  - `annotatorUserId: String (FK)`: Annotator identifier.
  - `annotatorRole: Enum`: `PRIMARY_ANNOTATOR`, `SECONDARY_INDEPENDENT_ANNOTATOR`, `ADJUDICATOR`.
  - `labelsJson: String`: Manually assigned labels.
  - `evidenceSpansJson: String`: Manually highlighted exact text spans.
  - `notes: String?`.
- **Relationships:** Many-to-one with `GoldenSetRecord` and `User`.
- **Lifecycle / Status:** `DRAFT` $\rightarrow$ `FINAL`.
- **Sensitive Information:** Contains annotator ID.
- **Constraints & Indexes:** `UNIQUE(goldenRecordId, annotatorUserId)`.

---

### Entity 12: `ResearchTheme`
- **Purpose:** Represents an identified qualitative pattern or friction cluster influencing the 90-day repeat booking decision (e.g. *"Opaque Post-Service Spare Parts Pricing Causes Repeat Hesitation"*).
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `themeCode: String (unique)`: e.g. `TH-UC-01`, `TH-UC-02`.
  - `title: String`: Conclusion-led theme title.
  - `currentVersionNumber: Int`: Active version pointer.
  - `researchLane: Enum`: `EXPLORATORY_DISCOVERY` (provisional AI theme) vs `VALIDATED_RESEARCH` (researcher approved).
  - `primaryCategory: Enum`: Core Urban Company service category.
  - `journeyStage: Enum`: Primary lifecycle friction stage.
  - `isApproved: Boolean`: Whether verified by PM.
- **Relationships:** One-to-many with `ThemeVersion`, `ThemeEvidence`, `ResearchInsight`.
- **Lifecycle / Status:** `CANDIDATE` $\rightarrow$ `RESEARCHER_REVIEWED` $\rightarrow$ `VALIDATED` $\rightarrow$ `DEPRECATED` | `MERGED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(themeCode)`, `INDEX(researchLane, primaryCategory)`.

---

### Entity 13: `ThemeVersion`
- **Purpose:** Immutable historical audit log capturing definition updates, scope changes, splits, or merges for a `ResearchTheme`.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `themeId: String (FK)`: Parent theme.
  - `versionNumber: Int`: 1, 2, 3...
  - `definition: String`: Detailed operational description.
  - `representativeQuote: String`: Primary anchoring quote.
  - `representativeRecordId: String (FK)`: Record providing representative quote.
  - `changeType: Enum`: `CREATION`, `DEFINITION_UPDATE`, `SCOPE_NARROWED`, `SCOPE_EXPANDED`, `SPLIT`, `MERGE`.
  - `changeRationale: String`: Why the theme definition changed.
  - `changedByUserId: String (FK)`: Actor.
  - `validFrom: DateTime`, `validUntil: DateTime?`.
- **Relationships:** Many-to-one with `ResearchTheme` and `User`.
- **Lifecycle / Status:** Immutable historical record.
- **Sensitive Information:** Contains researcher ID.
- **Constraints & Indexes:** `UNIQUE(themeId, versionNumber)`.

---

### Entity 14: `ThemeEvidence`
- **Purpose:** Explicit junction entity linking an individual `SourceRecord` to a `ResearchTheme`, categorizing it as supporting evidence or counterevidence.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `themeId: String (FK)`: Target theme.
  - `sourceRecordId: String (FK)`: Linked customer record.
  - `evidenceDirection: Enum`: `SUPPORTS_THEME`, `CONTRADICTS_THEME` (counterevidence), `NEUTRAL_CONTEXT`.
  - `citationNote: String`: PM commentary explaining how this record grounds or challenges the theme.
  - `addedByUserId: String (FK)`: Researcher who curated this link.
  - `isHumanVerified: Boolean`: True if curated by human, false if AI candidate.
- **Relationships:** Many-to-one with `ResearchTheme` and `SourceRecord`.
- **Lifecycle / Status:** `PROVISIONAL` $\rightarrow$ `VERIFIED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(themeId, sourceRecordId)`.

---

### Entity 15: `ResearchInsight`
- **Purpose:** Represents an actionable PM synthesis or causal finding derived from one or more validated research themes.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `insightCode: String (unique)`: e.g. `INS-UC-01`.
  - `title: String`: Conclusion-led statement.
  - `observationSummary: String`: What was observed in customer feedback.
  - `aiInferenceSummary: String`: What patterns were surfaced by model analysis.
  - `researcherConclusion: String`: What the PM concluded causally regarding 90-day repeat friction.
  - `limitationsAndGaps: String`: Explicit unknowns and boundary conditions.
  - `status: Enum`: `DRAFT`, `VALIDATED`, `SUPERSEDED`.
- **Relationships:** One-to-many with `InsightEvidence`, many-to-many with `ResearchTheme`.
- **Lifecycle / Status:** `DRAFT` $\rightarrow$ `VALIDATED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(insightCode)`.

---

### Entity 16: `InsightEvidence`
- **Purpose:** Junction entity linking a `ResearchInsight` to supporting and disconfirming `SourceRecord` entries.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `insightId: String (FK)`: Parent insight.
  - `sourceRecordId: String (FK)`: Cited record.
  - `evidenceRole: Enum`: `PRIMARY_EVIDENCE`, `COUNTER_EVIDENCE`, `EDGE_CASE`.
- **Relationships:** Many-to-one with `ResearchInsight` and `SourceRecord`.
- **Lifecycle / Status:** Immutable.
- **Constraints & Indexes:** `UNIQUE(insightId, sourceRecordId)`.

---

### Entity 17: `ProductOpportunity`
- **Purpose:** Represents a concrete product intervention designed to remove customer friction and lift the 90-day repeat booking rate.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `opportunityCode: String (unique)`: e.g. `OPP-UC-01`.
  - `title: String`: Feature or intervention title.
  - `problemStatement: String`: Grounded in customer evidence.
  - `proposedSolution: String`: Customer-side digital product specification.
  - `targetCategory: Enum`: Applicable service category.
  - `targetSegment: String`: Behavioral segment targeted.
  - `severityScore: Float`: 1.0 to 5.0 (Weight: 25%).
  - `evidenceStrengthScore: Float`: 1.0 to 5.0 (Weight: 25%).
  - `potentialRepeatImpactScore: Float`: 1.0 to 5.0 (Weight: 20%).
  - `customerAddressabilityScore: Float`: 1.0 to 5.0 (Weight: 15%).
  - `assignmentFeasibilityScore: Float`: 1.0 to 5.0 (Weight: 15%).
  - `calculatedPriorityScore: Float`: 0 to 100 calculated score.
  - `pmOverrideScore: Float?`: Manual PM priority score.
  - `pmOverrideRationale: String?`: Justification for override.
  - `opportunityLifecycle: Enum`: `AI_PROPOSED`, `RESEARCHER_REVIEWED`, `RESEARCH_VALIDATED`, `PRIORITIZED`, `REJECTED`, `DEFERRED`.
- **Relationships:** One-to-many with `OpportunityEvidence`, many-to-one with `ResearchInsight`.
- **Lifecycle / Status:** `AI_PROPOSED` $\rightarrow$ `PRIORITIZED` | `REJECTED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `UNIQUE(opportunityCode)`, `INDEX(opportunityLifecycle)`.

---

### Entity 18: `OpportunityEvidence`
- **Purpose:** Junction entity connecting a `ProductOpportunity` directly to cited `SourceRecord` items, proving evidence traceability.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `opportunityId: String (FK)`: Parent opportunity.
  - `sourceRecordId: String (FK)`: Underlying customer record.
  - `evidenceCategory: Enum`: `CUSTOMER_PAIN_POINT`, `WORKAROUND_BEHAVIOR`, `COUNTER_EXAMPLE`.
  - `relevanceRationale: String`.
- **Relationships:** Many-to-one with `ProductOpportunity` and `SourceRecord`.
- **Lifecycle / Status:** Immutable.
- **Constraints & Indexes:** `UNIQUE(opportunityId, sourceRecordId)`.

---

### Entity 19: `ResearchInvestigation`
- **Purpose:** Represents an active PM research workspace or investigation session focused on a specific 90-day repeat retention problem.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `title: String`: e.g. *"AC Repair Summer Cohort 90-Day Churn Investigation"*.
  - `investigationObjective: String`: Explicit inquiry statement.
  - `leadResearcherUserId: String (FK)`.
  - `status: Enum`: `ACTIVE`, `COMPLETED`, `ARCHIVED`.
  - `startedAt: DateTime`, `completedAt: DateTime?`.
- **Relationships:** One-to-many with `ResearchQuestion`, `ResearchDecision`.
- **Lifecycle / Status:** `ACTIVE` $\rightarrow$ `COMPLETED`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(leadResearcherUserId, status)`.

---

### Entity 20: `ResearchQuestion`
- **Purpose:** A specific hypothesis or decomposed investigative query formulated by the PM or proposed by the Research Copilot.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `investigationId: String (FK)`: Parent investigation.
  - `parentQuestionId: String? (FK)`: Hierarchical question decomposition.
  - `questionText: String`: e.g. *"Do customers who experience unexpected spare-parts pricing book any other category within 90 days?"*
  - `queryIntent: Enum`: `EXPLORE_FRICTION`, `RETRIEVE_COUNTEREVIDENCE`, `COMPARE_SEGMENTS`.
  - `copilotDecompositionJson: String?`: Subquestions generated by AI.
  - `evidenceStatus: Enum`: `UNINVESTIGATED`, `SUFFICIENT_EVIDENCE_FOUND`, `INSUFFICIENT_EVIDENCE`.
- **Relationships:** Many-to-one with `ResearchInvestigation`, self-referencing hierarchy.
- **Lifecycle / Status:** `OPEN` $\rightarrow$ `ANSWERED` | `INSUFFICIENT_EVIDENCE`.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(investigationId)`.

---

### Entity 21: `ResearchDecision`
- **Purpose:** A formal PM Decision Record concluding an investigation, capturing defensible product conclusions or explicit insufficient-evidence findings.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `investigationId: String (FK)`: Parent investigation.
  - `decisionTitle: String`: e.g. *"Prioritize Transparent Pre-Service Pricing Diagnostics MVP"*.
  - `conclusionSummary: String`: Synthesized decision.
  - `isDefensibleConclusion: Boolean`: True if backed by validated evidence; false if inconclusive.
  - `evidenceDenominator: Int`: Count of unique verified records inspected.
  - `counterEvidenceCount: Int`: Count of disconfirming records reviewed.
  - `limitationsAccepted: String`: Explicit unknowns accepted by PM.
  - `approvedByUserId: String (FK)`: PM sign-off.
  - `decidedAt: DateTime`.
- **Relationships:** Many-to-one with `ResearchInvestigation` and `User`.
- **Lifecycle / Status:** Immutable decision record.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(investigationId)`.

---

### Entity 22: `GoldenSetRecord`
- **Purpose:** A curated benchmark dataset of approximately 20 diverse customer feedback records with ground-truth human annotations used to evaluate AI classification and extraction accuracy.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `sourceRecordId: String (FK)`: Reference to actual customer record.
  - `selectionCategory: String`: AC, Salon, Cleaning, Multilingual, Ambiguous.
  - `consensusLabelsJson: String`: Adjudicated ground-truth classifications.
  - `consensusSpansJson: String`: Adjudicated ground-truth text spans.
  - `difficultyTier: Enum`: `STRAIGHTFORWARD`, `AMBIGUOUS`, `HARD_COUNTER_EXAMPLE`.
  - `addedAt: DateTime`.
- **Relationships:** One-to-one with `SourceRecord`, one-to-many with `Annotation`, `EvaluationResult`.
- **Lifecycle / Status:** Immutable evaluation baseline.
- **Sensitive Information:** Anonymized.
- **Constraints & Indexes:** `UNIQUE(sourceRecordId)`.

---

### Entity 23: `EvaluationRun`
- **Purpose:** Captures an execution of the evaluation suite against the Golden Set, recording precision, recall, citation accuracy, and span grounding metrics.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `modelIdentifier: String`: Model tested (`gemini-2.5-flash`).
  - `promptVersion: String`: Prompt tested.
  - `runTimestamp: DateTime`.
  - `macroF1: Float`: Overall F1 score across dimensions.
  - `spanConcordanceAccuracy: Float`: % of spans that are exact character matches.
  - `unsupportedClaimRate: Float`: % of AI claims with unanchored quotes.
  - `interAnnotatorAgreementKappa: Float?`: Cohen's Kappa between human annotators where genuinely measured.
- **Relationships:** One-to-many with `EvaluationResult`.
- **Lifecycle / Status:** Immutable run record.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(modelIdentifier, promptVersion)`.

---

### Entity 24: `EvaluationResult`
- **Purpose:** Granular record-level comparison between AI output and human ground truth for a single record in an `EvaluationRun`.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `evaluationRunId: String (FK)`: Parent run.
  - `goldenRecordId: String (FK)`: Evaluated record.
  - `aiOutputJson: String`: Generated extraction.
  - `groundTruthJson: String`: Human consensus.
  - `isCorrect: Boolean`, `discrepancyType: String?`.
  - `isMeaningfulError: Boolean`: Flagged for required case-study review.
- **Relationships:** Many-to-one with `EvaluationRun` and `GoldenSetRecord`.
- **Lifecycle / Status:** Immutable.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(evaluationRunId, isCorrect)`.

---

### Entity 25: `AIInteractionLog`
- **Purpose:** Complete audit trail of every raw prompt submitted to Gemini and every raw JSON completion returned, ensuring 100% reproducibility and debugging transparency.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `sourceRecordId: String? (FK)`: Target record (if batch extraction).
  - `copilotQueryId: String?`: Copilot inquiry (if chat).
  - `modelName: String`: Exact model string.
  - `promptPayload: String`: Full prompt string sent to API.
  - `rawResponsePayload: String`: Raw response received.
  - `tokenPromptCount: Int`, `tokenCandidateCount: Int`.
  - `durationMs: Int`: Latency in milliseconds.
  - `httpStatus: Int`: 200, 429, 500.
  - `errorMessage: String?`.
  - `loggedAt: DateTime`.
- **Relationships:** Optional FK to `SourceRecord`.
- **Lifecycle / Status:** Immutable append-only log.
- **Sensitive Information:** Sanitized prompt text only; zero raw PII.
- **Constraints & Indexes:** `INDEX(loggedAt)`, `INDEX(sourceRecordId)`.

---

### Entity 26: `User` (`AccessControl`)
- **Purpose:** Represents an authenticated researcher or guest reviewer accessing the platform, governing role-based permissions across public, reviewer, and administrative tiers.
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `email: String (unique)`: Authenticated email.
  - `name: String`: Display name.
  - `role: Enum`: `PUBLIC_DEMO_VIEWER`, `RESEARCHER_REVIEWER`, `SYSTEM_ADMIN`.
  - `canReviewClassifications: Boolean`: Permission to approve/revise extractions.
  - `canPublishDecisions: Boolean`: Permission to lock formal PM decision records.
  - `createdAt: DateTime`, `lastActiveAt: DateTime?`.
- **Relationships:** One-to-many with `HumanReview`, `ResearchInvestigation`, `ResearchDecision`, `AuditEvent`.
- **Lifecycle / Status:** `ACTIVE`, `SUSPENDED`.
- **Sensitive Information:** Email and user profile.
- **Constraints & Indexes:** `UNIQUE(email)`, `INDEX(role)`.

---

### Entity 27: `AuditEvent`
- **Purpose:** Security and compliance append-only log capturing critical system actions (theme merges, decision publications, data exports, PII overrides).
- **Primary Identifier:** `id: String (cuid)`
- **Important Fields:**
  - `userId: String (FK)`: Actor.
  - `eventType: String`: `THEME_APPROVED`, `DECISION_LOCKED`, `CSV_EXPORTED`, `RECORD_DELETED`.
  - `entityType: String`: e.g. `ResearchTheme`, `ResearchDecision`.
  - `entityId: String`: Target entity primary key.
  - `actionDetailsJson: String`: Detailed audit context.
  - `ipAddress: String?`: Sanitized audit IP.
  - `occurredAt: DateTime`.
- **Relationships:** Many-to-one with `User`.
- **Lifecycle / Status:** Immutable append-only audit trail.
- **Sensitive Information:** None.
- **Constraints & Indexes:** `INDEX(userId, eventType)`, `INDEX(occurredAt)`.
