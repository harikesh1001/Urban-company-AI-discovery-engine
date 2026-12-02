# Phase 3A — Architecture Decision Register (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-ADR-3A-011-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R2` / `3A-R3` / `3A-R4`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Decision Governance & Status Taxonomy

Revision 1 enforces disciplined status labeling across all Architecture Decision Records (ADRs) so architectural choices are never confused with verified production readiness:
- **`IMPLEMENTED_AND_VERIFIED`:** Code exists in baseline commit `a3a459e` and passes automated Vitest verification.
- **`DECIDED`:** Architecture choice approved in specification; implementation not yet built in `src/`.
- **`PENDING_VERIFICATION`:** Technical dependency or runtime quota whose live operational behavior remains unverified until Phase 3B setup/testing.
- **`ASSUMPTION`:** Explicit working constraint or expectation subject to change if verification fails.
- **`SUPERSEDED_BY_R1`:** Prior decision refined or corrected in Revision 1 with documented trade-off.

---

## 2. Preserved & Revised Architecture Decision Records

### ADR-01: Single Storage Provider — PostgreSQL Only (Supabase Free Tier Verified First)
- **Status:** `DECIDED` *(Supabase free-tier availability & connectivity: `PENDING_VERIFICATION` in Phase 3B Step 1)*
- **Context:** Maintaining parallel SQLite and PostgreSQL schemas across MVP entities creates FTS (`tsvector` GIN vs `LIKE`/`FTS5`), JSONB, and array-type drift inside a 12-day delivery window.
- **Decision (Updated per Phase 3B Correction):** Adopt **PostgreSQL (`provider = "postgresql"`)** on **Supabase Free Tier** as the **single Prisma datasource provider**, subject to verifying free-tier Supabase availability and connectivity in Phase 3B Step 1. Do **not** maintain parallel SQLite and PostgreSQL application schemas.
- **Preservation Note:** `src/lib/db.ts` workspace-isolation safety guards remain `IMPLEMENTED_AND_VERIFIED` via Vitest unit tests (`tests/unit/database_isolation.test.ts`), protecting the parent devotional project's SQLite database.

---

### ADR-02: AI Inference Engine — Gemini 2.5 Flash Free-Tier-First + Zero Paid Fallback
- **Status:** `DECIDED` *(Free-tier live account quota: `PENDING_VERIFICATION`)*
- **Context:** Requires structured JSON extraction and grounded Copilot synthesis at strict **₹0 cost**.
- **Decision:** Retain **Google Gemini 2.5 Flash (`gemini-2.5-flash`)** free tier via `@google/genai`, capped client-side at 10 RPM, with **zero paid fallback and zero automatic billing**.
- **Revision (`3A-R3-B`) Modification:** Clarified that deterministic rule-based fallback (`regex-fallback-v1`) is **NOT equivalent** to Gemini or human classification. All fallback outputs MUST be tagged `classificationSource = 'DETERMINISTIC_FALLBACK'`, `confidenceScore = null`, and `reviewStatus = 'REQUIRES_HUMAN_REVIEW'`.

---

### ADR-03: Multi-Dimensional, Multi-Label Taxonomy & Multi-Label Themes
- **Status:** `DECIDED` *(Upgraded in Revision `3A-R2-C`)*
- **Context:** Customer feedback is multi-faceted, and research themes routinely span multiple categories or journey stages (e.g., Pricing Surprise occurring across AC Repair and Home Cleaning in both Pre-Booking and Post-Service).
- **Revision (`3A-R2-C`) Fix:** Previously, ADR-03 called for multi-label records while `ResearchTheme` enforced single mandatory `primaryCategory` and `journeyStage` columns. Revision 1 resolves this mismatch by adding **`RecordClassificationLabel`** and **`ThemeClassification`** junctions linking records and themes to multi-label `ClassificationLabel` records. Any single descriptor on `ResearchTheme` is strictly an optional, non-authoritative UI cache.

---

### ADR-04: Span Integrity Validation vs. Human Claim Support
- **Status:** `DECIDED` *(Upgraded in Revision `3A-R1-E` / `3A-R3-C`)*
- **Context:** Verbatim character-offset substring matching (`sanitizedContent.slice(start, end) === exactText`) prevents quote fabrication, but early drafts conflated verbatim string existence with valid analytical support.
- **Decision:** Preserve deterministic character-offset substring validation for **Span Integrity**, while explicitly requiring **Human Claim-Support Audit** (`claimSupportAuditStatus = 'HUMAN_SUPPORTED'`) to verify semantic justification and prevent overstated causal inferences.

---

### ADR-05: Conversation Threading Strategy — Hybrid Root Pointer + Occurrence Thread Key
- **Status:** `DECIDED` *(Aligned with `SourceOccurrence` in `3A-R2`)*
- **Decision:** Retain `ConversationThread` keyed by `${sourceKey}:${externalThreadId}` with optional `parentOccurrenceId`, linking to `SourceOccurrence` (`1:N`) so nested Reddit/X/App Store replies preserve speaker context without SQLite recursive CTEs.

---

### ADR-06: Dual-Lane Research Governance & Domain Context Isolation
- **Status:** `DECIDED` *(Clarified in Revision `3A-R1-D`)*
- **Decision:** Maintain strictly isolated **`EXPLORATORY_DISCOVERY`** and **`VALIDATED_RESEARCH`** lanes, governed by a 5-gate human promotion checklist. Additionally enforce orthogonal **`domainScope`** separation (`URBAN_COMPANY_SPECIFIC` vs `BROADER_HOME_SERVICES_CONTEXT`) so general home-services habits never impersonate Urban Company customer churn.

---

### ADR-07: In-Memory PII Sanitization Before Persistence (No Raw PII Stored)
- **Status:** `DECIDED` *(Revised in `3A-R3-E`; replaces raw text storage in v1)*
- **Revision (`3A-R3-E`) Fix:** Initial drafts stored both unmodified `rawContent` and `cleanedContent` on `SourceRecord`, contradicting "zero-PII-before-persistence," and used an overly broad address regex + unimplemented NER claim.
- **Decision:** Scrub PII synchronously **in memory** using bounded deterministic regex + salutation patterns ONLY (no unimplemented NER), store `rawContentSha256` (checksum) + `sanitizedContent`, and discard the unsanitized raw buffer immediately. Never retain signed consent forms; store minimal consent flags (`consentRecorded`, `consentCapturedAt`, `researchProtocolVersion`) only.

---

### ADR-08: Historical Evidence Window (24-Month Weighted Horizon)
- **Status:** `DECIDED`
- **Decision:** Segment dated records across `0–6m` (weight `1.0`), `7–12m` (`0.6`), and `13–24m` (`0.25`); exclude `>24m`. Records lacking platform timestamps are tagged `publicationDateStatus = 'UNKNOWN_DATE'` and penalized from dominating current priority claims.

---

### ADR-09: Source Occurrence Preservation & Exact Citation Resolution *(Updated)*
- **Status:** `DECIDED`
- **Context:** Placing `UNIQUE(contentHash)` directly on `SourceRecord` discarded cross-posted platform URLs, publication dates, and provenance metadata when identical reviews appeared on multiple platforms. Moreover, citations pointing only to `SourceRecord` remain ambiguous across multiple occurrences.
- **Decision:** Separate canonical text (`SourceRecord`, non-unique `contentHash` index) from platform appearances (**`SourceOccurrence`**, `1:N`), AND require `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and Copilot responses to reference the exact verified **`sourceOccurrenceId`** (platform + original URL) alongside `evidenceSpanId`. Strictly forbid cross-platform author pseudonym matching.

---

### ADR-10: Deterministic Tag-Tuple Evidence Grouping *(Supersedes Dynamic ML Clustering in `3A-R3-A`)*
- **Status:** `DECIDED` *(Replaces underspecified clustering)*
- **Context:** Unspecified vector/ML clustering adds unjustified complexity and instability on a 40–250 record assignment corpus at ₹0 budget.
- **Decision:** Use deterministic grouping on validated `(domainScope, serviceCategory, frictionCategory)` tuples + lexical Jaccard splitting ($>15$ records), requiring $\ge 3$ unique records across $\ge 2$ distinct sources, preserving `UNGROUPED_OUTLIER` records cleanly, and requiring human researcher theme naming.

---

### ADR-11: PostgreSQL Full-Text Search & Structured Filters First *(No Vector DB — `3A-R3-D`)*
- **Status:** `DECIDED`
- **Decision:** Use PostgreSQL `tsvector`/`tsquery` + structured metadata filters (local SQLite `LIKE`/`FTS5` fallback) for Copilot retrieval. Defer `pgvector`/embeddings and separate vector databases unless post-submission scale justifies added operational cost.

---

### ADR-12: Read-Only Public Deployment + Local Researcher Admin *(Updated per Phase 3B Correction)*
- **Status:** `DECIDED` *(Deployment verification: `PENDING_VERIFICATION`)*
- **Context:** Building custom multi-role authentication (`User` tables, sessions, login UI) and securing public write endpoints consumes critical days without aiding core discovery research.
- **Decision:** Public Vercel deployment runs strictly in **read-only mode (`READ_ONLY_PUBLIC_MODE=true`)** serving validated public/summary intelligence with zero public write endpoints (`POST`/`PATCH`/`DELETE` mutations disabled / `HTTP 403`). All ingestion, verification, and curation run locally (or behind an explicitly protected admin setup). Do **not** build custom multi-role auth unless a demonstrated requirement makes it necessary. Separate deployment/admin environment checks completely from Zod payload validation.

---

### ADR-13: Assignment MVP Implementation Subset (19 Core Models of 31 Conceptual Entities)
- **Status:** `DECIDED`
- **Context:** Full 31-entity normalization adds lookup and workflow table overhead (`ConversationThread`, 4 taxonomy lookup tables, `Annotation`, `InsightTheme`, `ResearchInvestigation`, `ResearchDecision`, `User`, `AuditEvent`) that risks Phase 3B–3C delivery before Dec 13.
- **Decision:** Retain all 31 entities in the conceptual architecture while implementing strictly the **19 core MVP Prisma entities**: `Source`, `SourceCollectionRun`, `SourceRecord`, `SourceOccurrence`, `EvidenceSpan`, `AIClassification`, `HumanReview`, `ResearchTheme`, `ThemeVersion`, `ThemeEvidence`, `ResearchQuestion`, `ResearchInsight`, `InsightEvidence`, `ProductOpportunity`, `OpportunityEvidence`, `GoldenSetRecord`, `EvaluationRun`, `EvaluationResult`, and `AIInteractionLog`. Multi-label taxonomy registries live in Zod-validated TypeScript enums (`aspectTagsJson` / `classificationTagsJson` Postgres `Json`), keeping multi-dimensional fidelity with far faster delivery.

---

### ADR-14: Separate Tracking & Reporting of Discovery Interviews (5–6) vs. MVP Usability Tests (3+)
- **Status:** `DECIDED`
- **Decision:** Enforce explicit separation (`primaryResearchType = 'DISCOVERY_INTERVIEW'` vs `'MVP_USABILITY_TEST'`), distinct protocols, separate participants/sessions, and separate synthesis sections so exploratory customer interviews and MVP usability tests are never combined or double-counted.
