# Phase 3A — Architecture Decision Register (ADRs)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Governance Standard:** Lightweight Architecture Decision Records (ADR Format)

---

## 1. Overview & Decision Framework

This document records the foundational architectural decisions governing the Urban Company AI Discovery Engine. Each record articulates the business context, alternatives considered, technical trade-offs, and downstream consequences.

---

## 2. Architecture Decision Records

### ADR-01: Storage Engine Selection (Local SQLite + Production Supabase PostgreSQL)
- **Status:** `APPROVED`
- **Context:** The system requires a relational data store capable of handling 27 normalized entities, foreign keys, unique constraints, and JSON fields, operating at ₹0 cost both locally for evaluators and in production.
- **Alternatives Considered:**
  1. *MongoDB / NoSQL:* Flexible schema, but lacks strict relational integrity across 6-level evidence provenance chains.
  2. *Pure In-Memory / Flat JSON:* Zero setup, but lacks indexing, query filtering, and audit persistence.
  3. *Local SQLite (Dev) + Supabase Managed PostgreSQL (Production):* Single Prisma ORM abstraction, zero configuration for local reviewers, zero-cost cloud hosting on Supabase free tier.
- **Decision:** Adopt Local SQLite (`prisma/dev.db`) for immediate local zero-dependency testing, configured to deploy to Supabase PostgreSQL for cloud deployment.
- **Consequences:** All Prisma queries must avoid database-specific vendor locks (e.g., using standard types and avoiding raw SQLite-only or Postgres-only SQL).

---

### ADR-02: AI Model Selection (Google Gemini 2.5 Flash Free Tier)
- **Status:** `APPROVED`
- **Context:** The discovery engine requires fast LLM inference for structured JSON extraction, sentiment analysis, and synthesis without incurring subscription or token costs.
- **Alternatives Considered:**
  1. *OpenAI GPT-4o-mini:* Reliable, but requires a paid API balance with credit card billing. Violates ₹0 budget.
  2. *Local LLM via Ollama / LLaMA-3:* Truly free and private, but requires high-end local GPUs (16GB+ VRAM) which evaluators may not possess.
  3. *Google Gemini 2.5 Flash (Free Tier):* Generous free quota (15 RPM, 1M TPM, 1,500 RPD), low latency, native JSON schema support.
- **Decision:** Select Google Gemini 2.5 Flash (`gemini-2.5-flash`) via Google AI Studio free-tier API keys, backed by deterministic rule-based local fallbacks.
- **Consequences:** Pipeline must enforce strict client-side rate limiting (10 RPM) and handle 429 backoff gracefully.

---

### ADR-03: Classification Architecture (Aspect-Level Multi-Labeling)
- **Status:** `APPROVED`
- **Context:** Customer feedback about home services is inherently multi-faceted: a customer may express positive sentiment about a technician's politeness while simultaneously expressing severe dissatisfaction with hidden pricing surcharges.
- **Alternatives Considered:**
  1. *Single-Label Overall Sentiment:* Classifying an entire review as simply "Negative" or "Positive". Destroys actionable nuance.
  2. *Aspect-Level Multi-Label Classification:* Extracting separate classifications across Category, Journey Stage, Friction Type, and Repeat Severity, linked to specific text spans.
- **Decision:** Implement Aspect-Level Multi-Label Classification with dedicated dimensions.
- **Consequences:** Requires multi-target schema (`AIClassification` linked to `ClassificationLabel` and `EvidenceSpan`), increasing schema complexity in exchange for high-resolution analytical precision.

---

### ADR-04: Grounding Verification Method (Deterministic Substring Matching)
- **Status:** `APPROVED`
- **Context:** To eliminate LLM hallucinations, the platform must verify that cited quotes are authentic excerpts from user text.
- **Alternatives Considered:**
  1. *Embedding Vector Cosine Similarity:* Flexible and tolerant of minor wording variations, but non-deterministic and allows subtly distorted quotes to pass.
  2. *Deterministic Character-Offset Substring Matching:* Exact string search (`content.slice(startOffset, endOffset) === exactText`).
- **Decision:** Enforce Deterministic Character-Offset Substring Matching. Any span that fails exact character alignment is rejected (`ERR_GROUNDING_OFFSET_MISMATCH`).
- **Consequences:** Zero tolerance for LLM paraphrasing. Prompt engineering must explicitly instruct the LLM to output verbatim substrings only.

---

### ADR-05: Conversation Threading Strategy (Hybrid Root-Pointer + Flat Thread Key)
- **Status:** `APPROVED`
- **Context:** Public feedback (especially on Twitter/X or Reddit) occurs in conversational threads where an initial complaint is followed by an official Urban Company support response and customer follow-up.
- **Alternatives Considered:**
  1. *Deep Recursive Tree (Parent-Child Pointers):* Requires recursive Common Table Expressions (CTEs) for querying, impacting performance on SQLite.
  2. *Flat Thread Key with Root Pointer:* Every message stores `threadKey` and optional `parentRecordId`.
- **Decision:** Adopt Hybrid Root-Pointer with Flat Thread Key. Fetching an entire conversation requires a simple indexed lookup: `WHERE threadKey = ? ORDER BY publishedAt ASC`.
- **Consequences:** Thread queries execute in $< 5\,\text{ms}$ on SQLite without recursive joins.

---

### ADR-06: Dual-Lane Research Model (Explicit Lane Isolation)
- **Status:** `APPROVED`
- **Context:** Exploratory AI clustering surfaces both valuable signals and noisy or erroneous hypotheses. Product managers need rapid discovery without polluting executive roadmap decisions.
- **Alternatives Considered:**
  1. *Single Status Flag:* Using a boolean `isValidated` flag on themes. Leads to accidental inclusion in executive dashboards and PRDs.
  2. *Architectural Dual-Lane Separation:* Distinct enum `researchLane = 'EXPLORATORY' | 'VALIDATED'` with programmatic promotion gates and UI partition.
- **Decision:** Enforce Architectural Dual-Lane Separation.
- **Consequences:** Explanations and metrics intended for executive review strictly filter `WHERE researchLane = 'VALIDATED'`. Candidate themes remain segregated in the exploratory workspace until approved.

---

### ADR-07: PII Redaction Strategy (Ingestion Boundary Sanitization)
- **Status:** `APPROVED`
- **Context:** User feedback may contain mobile numbers, society names, or personal identities. Under Indian DPDPA (2023), persisting unnecessary PII incurs legal liability.
- **Alternatives Considered:**
  1. *Display-Time Masking:* Persist raw text in the database and mask it only when rendering UI. Leaves sensitive data vulnerable to database leaks and LLM transmission.
  2. *Ingestion Boundary Sanitization:* Redact PII in memory before disk writes or API dispatches.
- **Decision:** Implement Ingestion Boundary Sanitization. Raw PII is never stored in persistent SQLite/Postgres tables and never transmitted to external AI endpoints.
- **Consequences:** Regex and dictionary filters must execute efficiently during Stage 4 of the pipeline.

---

### ADR-08: Historical Time Window (24-Month Weighted Horizon)
- **Status:** `APPROVED`
- **Context:** Urban Company's app UI, service pricing, and customer terms change frequently. Using 5-year-old reviews would misdiagnose current repeat friction.
- **Alternatives Considered:**
  1. *Rolling 90-Day Window:* Highly current, but provides insufficient sample volume for infrequent services (e.g., bi-annual AC servicing).
  2. *All-Time Unbounded:* High volume, but polluted by obsolete policies and legacy app versions.
  3. *24-Month Weighted Horizon:* 0–6 months (Primary, Weight 1.0), 7–12 months (Supporting, Weight 0.6), 13–24 months (Historical, Weight 0.25).
- **Decision:** Adopt the 24-Month Weighted Horizon.
- **Consequences:** Ingestion pipeline discards records older than 24 months, and aggregation queries apply temporal weighting factors.
