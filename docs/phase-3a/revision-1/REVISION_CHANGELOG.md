# Revision 1 Changelog (`3A-R1` to `3A-R4`)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-CHANGELOG-3A-R1`  
**Date:** December 1, 2026  
**Baseline Commit Preserved:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## Summary of Controlled Revision Passes

All 12 original Phase 3A documents remain untouched in `docs/phase-3a/` as a recoverable baseline. Revised versions live in `docs/phase-3a/revision-1/`.

---

## 1. Pass `3A-R1`: Research Methodology, Evidence Rules & Evaluation

| ID | Original Issue in Baseline v1.0 | Correction Applied in Revision 1 | Affected Documents |
| :-: | :--- | :--- | :--- |
| **R1-01** | 20 synthetic examples (`GB-01`..`GB-20`) described as *"hand-curated, verified public records"* without URLs, IDs, or dates. | Reclassified all 20 as **`SYNTHETIC_TEST_FIXTURE`** (`SYN-01`..`SYN-20`). Strictly barred from empirical counts, customer claims, or real gold accuracy. Specified 11 mandatory metadata fields for the genuine Gold Set to be built later. | `EVALUATION_AND_EVIDENCE_LOG`, `EVIDENCE_AND_PROVENANCE_SPEC`, `ACCEPTANCE_CRITERIA` |
| **R1-02** | Contradiction: Stage 4 claimed HTTP 200 + hash match assigned `VERIFIED_PUBLIC`, while Section 7 required human inspection. | Clarified automated checks NEVER promote to `VERIFIED_PUBLIC`. Automated runs produce `UNVERIFIED_PUBLIC_CANDIDATE` only; a 6-point human researcher inspection gates promotion. | `EVIDENCE_AND_PROVENANCE_SPEC`, `AI_PIPELINE_SPEC`, `RESEARCH_LIFECYCLE` |
| **R1-03** | Public reviews treated as implicit evidence of 90-day churn/defection (`repeatBlockerSeverity: 5` or switch assumed from negative tone). | Prohibited inferring anchor booking, subsequent booking, 90-day repeat, churn, switch, or absence of need unless explicitly stated. Added explicit 7-value `customerRelationshipType` & 7-value `reportedRepeatBehavior` enums. Separated metric vs reported behavior vs hypothesis vs unknown. | `EVIDENCE_AND_PROVENANCE_SPEC`, `RESEARCH_LIFECYCLE`, `DOMAIN_MODEL`, `AI_PIPELINE_SPEC` |
| **R1-04** | Blurred scope between Urban Company reviews and general home-services context; evidence tier phrasing risked implying author truthfulness. | Separated `domainScope` (`URBAN_COMPANY_SPECIFIC` vs `BROADER_HOME_SERVICES_CONTEXT`) orthogonally from verification lanes (`EXPLORATORY` vs `VALIDATED`). Clarified tiers measure nature/specificity, not truthfulness. | `EVIDENCE_AND_PROVENANCE_SPEC`, `RESEARCH_LIFECYCLE`, `DOMAIN_MODEL` |
| **R1-05** | Evaluation conflated verbatim substring match with semantic support; cited unverified metrics (`82.4%->98.6%`, `74.1%->92.5%`, `61%->89.4%`) and "zero hallucination". | Separated 5 evaluation dimensions (`Span Integrity`, `Claim Support`, `Classification Agreement`, `Source Verification`, `Counterevidence Coverage`). Removed all unsupported accuracy percentages & zero-hallucination claims. Rewrote failure cases as proposed scenarios; marked Macro-$F_1$ targets provisional; prohibited synthetic second annotators. | `EVALUATION_AND_EVIDENCE_LOG`, `AI_PIPELINE_SPEC`, `ACCEPTANCE_CRITERIA` |

---

## 2. Pass `3A-R2`: Domain Model, ER Consistency & Auditability

| ID | Original Issue in Baseline v1.0 | Correction Applied in Revision 1 | Affected Documents |
| :-: | :--- | :--- | :--- |
| **R2-01** | Inconsistency: ER diagram linked junctions to `EvidenceSpan`, whereas Domain Model linked `ThemeEvidence`/`InsightEvidence`/`OpportunityEvidence` to `SourceRecord`. | Enforced uniform claim-level `evidenceSpanId` across `ThemeEvidence`, `InsightEvidence`, and `OpportunityEvidence`, plus added `InsightTheme` (pinned to `ThemeVersion`) across both Domain Model and ER Diagram (31 entities). | `DOMAIN_MODEL`, `ER_DIAGRAM`, `RESEARCH_LIFECYCLE` |
| **R2-02** | `UNIQUE(contentHash)` on `SourceRecord` discarded cross-posted platform URLs, collection dates, and source provenance on duplicate texts. | Removed `UNIQUE(contentHash)` and added **`SourceOccurrence`** (`1:N` child of `SourceRecord`) preserving every URL, platform, `externalRecordId`, timestamp, and source-scoped pseudonym. Prohibited cross-platform author matching. | `DOMAIN_MODEL`, `ER_DIAGRAM`, `EVIDENCE_AND_PROVENANCE_SPEC`, `DECISION_REGISTER` (ADR-09) |
| **R2-03** | Multi-label ADR-03 conflicted with single mandatory `primaryCategory` / `coreCategory` / `journeyStage` columns on `ResearchTheme`. | Added **`RecordClassificationLabel`** and **`ThemeClassification`** multi-label junctions; any single theme descriptor marked strictly as an optional cached display hint. | `DOMAIN_MODEL`, `ER_DIAGRAM`, `DECISION_REGISTER` (ADR-03) |
| **R2-04** | Incomplete `ThemeVersion` enum omitted rejection, rename, and retirement transitions and taxonomy version pinning. | Expanded `ThemeVersion.changeType` to include `CREATION`, `ACCEPTANCE`, `REJECTION`, `RENAME`, `DEFINITION_UPDATE`, `MERGE`, `SPLIT`, `RETIREMENT` with `previousVersionId`, predecessor/successor IDs, `taxonomyVersionId`, actor, timestamp, and rationale. | `DOMAIN_MODEL`, `ER_DIAGRAM`, `RESEARCH_LIFECYCLE` |

---

## 3. Pass `3A-R3`: Pipeline, APIs, Retrieval, Architecture & Security

| ID | Original Issue in Baseline v1.0 | Correction Applied in Revision 1 | Affected Documents |
| :-: | :--- | :--- | :--- |
| **R3-01** | Underspecified "dynamic semantic clustering" in Stage 10 without algorithm, outlier rules, evaluation, or corpus justification. | Replaced with transparent **Tag-Tuple + Lexical Overlap Evidence Grouping** (`>=3` unique records, `>=2` sources, `UNGROUPED_OUTLIER` preservation, human naming). | `AI_PIPELINE_SPEC`, `DECISION_REGISTER` (ADR-10), `ARCHITECTURE_OVERVIEW` |
| **R3-02** | Deterministic rule fallback risked appearing equivalent to Gemini or human labels. | Stamped fallback results with `classificationSource = 'DETERMINISTIC_FALLBACK'`, `confidenceScore = null`, `reviewStatus = 'REQUIRES_HUMAN_REVIEW'`. Preserved ₹0 no-paid-fallback policy. | `AI_PIPELINE_SPEC`, `API_AND_SERVICE_BOUNDARIES`, `DECISION_REGISTER` (ADR-02) |
| **R3-03** | Copilot lacked explicit observation vs interpretation separation and mandatory abstention contract. | Added 5-level `epistemicClaimBasis` (`DIRECT_OBSERVATION`, `AI_INTERPRETATION`, `RESEARCHER_INTERPRETATION`, `HYPOTHESIS`, `UNKNOWN`), mandatory **`INSUFFICIENT_EVIDENCE`** return state, assumption challenging, and counterevidence retrieval. | `API_AND_SERVICE_BOUNDARIES`, `AI_PIPELINE_SPEC`, `ARCHITECTURE_OVERVIEW` |
| **R3-04** | Needed explicit retrieval foundation and evaluation without a vector database. | Locked PostgreSQL FTS (`tsvector`/`tsquery` + GIN; SQLite dev fallback) + structured filters; defined retrieval evaluation benchmark protocol; explicitly deferred vector DB. | `API_AND_SERVICE_BOUNDARIES`, `ER_DIAGRAM`, `DECISION_REGISTER` (ADR-11) |
| **R3-05** | `SourceRecord` stored both unmodified `rawContent` and `cleanedContent` (contradicting zero-PII persistence); greedy address regex (`floor`, `block`); unimplemented NER claim; overclaimed DPDPA compliance; conflated Zod with auth; retained signed consent forms. | Replaced raw text storage with in-memory scrubbing + `sanitizedContent` + `rawContentSha256`; bounded address regex; removed NER claim; softened privacy wording ("designed with privacy principles in mind"); separated Auth/RBAC (`PUBLIC_DEMO_VIEWER` isolation) from Zod validation; prohibited storing signed consent forms. | `SECURITY_AND_PRIVACY`, `DOMAIN_MODEL`, `API_AND_SERVICE_BOUNDARIES`, `DECISION_REGISTER` (ADR-07, ADR-12) |

---

## 4. Pass `3A-R4`: Roadmap & Acceptance Criteria

| ID | Original Issue in Baseline v1.0 | Correction Applied in Revision 1 | Affected Documents |
| :-: | :--- | :--- | :--- |
| **R4-01** | Roadmap extended to December 20, 2026 (past deadline); marked unimplemented infrastructure as `VERIFIED`. | Rebuilt **12-day backward plan** from **Dec 13, 2026, 3:59 PM IST** (hard freeze Dec 13, 12:00 PM IST); prioritized the 9 required deliverables + Must/Should/Deferred triage; corrected dependency statuses to `PENDING_VERIFICATION` / `ASSUMPTION` / `IMPLEMENTED_AND_VERIFIED`. | `IMPLEMENTATION_ROADMAP`, `DECISION_REGISTER`, `ARCHITECTURE_OVERVIEW` |
---

## 5. Pre-Phase 3B Targeted Corrections (`Revision 1.1`)

Applied following conditional review approval of Revision 1 (zero code/schema/database edits made):

| ID | Pre-3B Feedback Point | Correction Applied | Affected Documents |
| :-: | :--- | :--- | :--- |
| **P3B-01** | Separate 5–6 genuine customer interviews from 3+ MVP usability tests. | Added `primaryResearchType` (`DISCOVERY_INTERVIEW` vs `MVP_USABILITY_TEST`), distinct protocols, parallel Dec 1 interview recruitment track, and separate reporting rules. | `IMPLEMENTATION_ROADMAP`, `EVIDENCE_AND_PROVENANCE_SPEC`, `DOMAIN_MODEL`, `RESEARCH_LIFECYCLE`, `ACCEPTANCE_CRITERIA`, `DECISION_REGISTER` (ADR-14) |
| **P3B-02** | Retain 31-entity conceptual model, implement only MVP entities prioritizing provenance, spans, review, questions, insights, and Evidence Log. | Scoped Prisma build strictly to **19 core MVP models**, deferring 12 nonessential overhead tables (`ConversationThread`, 4 taxonomy lookup tables, `Annotation`, `InsightTheme`, `ResearchInvestigation`, `ResearchDecision`, `User`, `AuditEvent`). | `DOMAIN_MODEL`, `ER_DIAGRAM`, `IMPLEMENTATION_ROADMAP`, `DECISION_REGISTER` (ADR-13) |
| **P3B-03** | Ensure every citation resolves to exact verified `SourceOccurrence` (platform + URL), even under deduplication. | Added mandatory `sourceOccurrenceId` FK on `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and Copilot `CopilotClaimBlock` / `retrievedEvidence` responses. | `DOMAIN_MODEL`, `ER_DIAGRAM`, `EVIDENCE_AND_PROVENANCE_SPEC`, `API_AND_SERVICE_BOUNDARIES`, `DECISION_REGISTER` (ADR-09), `ACCEPTANCE_CRITERIA` |
| **P3B-04** | Read-only public deployment + local/protected researcher admin; avoid custom multi-role auth / public write endpoints. | Configured Vercel public mode as `READ_ONLY_PUBLIC_MODE=true` (writes blocked `HTTP 403`), kept researcher admin local, deferred multi-role `User` auth tables completely. | `SECURITY_AND_PRIVACY`, `API_AND_SERVICE_BOUNDARIES`, `ARCHITECTURE_OVERVIEW`, `DECISION_REGISTER` (ADR-12), `IMPLEMENTATION_ROADMAP` |
| **P3B-05** | Single PostgreSQL Prisma provider (verify Supabase free-tier first); no parallel SQLite app schema. | Standardized `prisma/schema.prisma` on `provider = "postgresql"` (Supabase verified Stage 3B-1); dropped dual SQLite/Postgres app schema maintenance. | `ER_DIAGRAM`, `ARCHITECTURE_OVERVIEW`, `DECISION_REGISTER` (ADR-01), `IMPLEMENTATION_ROADMAP`, `ACCEPTANCE_CRITERIA` |

