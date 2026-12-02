# Phase 3A — AI Pipeline Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-PIPE-3A-005-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R3`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Pipeline Overview & Epistemic Boundaries

The Urban Company Discovery Engine transforms collected feedback into auditable qualitative research while strictly distinguishing four epistemic processing states across its stages:

1. **Deterministic Processing (`DETERMINISTIC`):** Normalization, in-memory PII scrubbing, hashing, occurrence logging, URL syntax validation, exact substring offset alignment, and rule-based evidence grouping. Zero generative guesswork.
2. **AI-Generated Candidate Classification (`AI_CANDIDATE`):** Multi-label structured extraction and hypothesis synthesis produced by Gemini 2.5 Flash (Free Tier). Always provisional and unvalidated; when Gemini fails or hits quota, rule-based fallback outputs are distinctly tagged **`DETERMINISTIC_FALLBACK`** and never equated to AI or human quality.
3. **Researcher-Reviewed Classification (`RESEARCHER_REVIEWED`):** Records and candidate labels inspected by a human reviewer (`VERIFIED_PUBLIC` promotion, relationship/repeat-behavior check, and human claim-support audit).
4. **Research-Validated Finding (`VALIDATED_RESEARCH`):** Cross-source themes, insights, and opportunities backed exclusively by researcher-verified evidence and documented counterevidence.

---

## 2. 15-Stage Hybrid Processing Pipeline

```mermaid
flowchart TD
    subgraph IngestionDeterministic["Stages 1-4: Ingestion & Privacy (Deterministic)"]
        S1["1. COLLECT\n(Capture raw text + SourceOccurrence metadata in memory)"] --> S2["2. NORMALIZE\n(NFKC Unicode, whitespace, completeness check)"]
        S2 --> S3["3. PRIVACY FILTER (IN MEMORY)\n(Bounded regex PII scrub BEFORE DB write; discard raw PII)"]
        S3 --> S4["4. OCCURRENCE LOG & ANALYTICAL DEDUP\n(Preserve every SourceOccurrence; cluster identical contentHash)"]
    end

    subgraph TriageAndPrep["Stages 5-6: Triage & Language Context"]
        S4 --> S5["5. SCOPE & RELEVANCE TRIAGE\n(Separate UC-Specific vs Contextual vs Partner/Spam)"]
        S5 --> S6["6. LANGUAGE PROCESS\n(Preserve sanitizedContent for spans; optional English gloss)"]
    end

    subgraph CandidateExtraction["Stages 7-9: Candidate Extraction & Grounding"]
        S6 --> S7["7. STRUCTURED EXTRACTION (AI Candidate / Fallback)\n(Gemini 2.5 Flash OR explicitly marked DETERMINISTIC_FALLBACK)"]
        S7 --> S8["8. SCHEMA & RELATIONSHIP VALIDATION\n(Validate multi-labels, Relationship Enum, Repeat Behavior Enum)"]
        S8 --> S9["9. SPAN INTEGRITY VALIDATION (Deterministic)\n(Exact substring check only; does NOT prove semantic support)"]
    end

    subgraph SynthesisAndGovernance["Stages 10-15: Grouping, Human Gate & Synthesis"]
        S9 --> S10["10. EVIDENCE GROUPING (Tag-Tuple + Lexical Overlap)\n(Deterministic grouping >=3 unique records across >=2 sources)"]
        S10 --> S11["11. HUMAN REVIEW GATE\n(Inspect source authenticity, fidelity, claim support & relationship)"]
        S11 --> S12["12. THEME VALIDATION & VERSIONING\n(Multi-label ThemeClassification + Immutable ThemeVersion)"]
        S12 --> S13["13. INSIGHT SYNTHESIS\n(Separate Observation, AI, Researcher, Unknown)"]
        S13 --> S14["14. OPPORTUNITY PRIORITIZATION\n(5-Factor Weighted Model; Customer-Side Digital Only)"]
        S14 --> S15["15. RESEARCH REPORT & EVIDENCE LOG\n(Exportable audit artifact + counterevidence & gaps)"]
    end
```

---

## 3. Detailed Stage Boundaries & Specifications

### Stage 1: COLLECT (`DETERMINISTIC`)
- **Purpose:** Ingest raw payloads from public store feeds, curated CSV/JSON batches, or primary interview logs into an ephemeral memory buffer.
- **Boundary:** Never persists directly without passing Stages 2–4; logs `SourceCollectionRun` start telemetry.

### Stage 2: NORMALIZE (`DETERMINISTIC`)
- **Purpose:** Apply NFKC Unicode normalization, strip unsafe HTML tags, and execute baseline completeness filtering (aligned with `src/lib/deduplication.ts` `checkRecordCompleteness`: reject empty, `< 15` chars, repeated-word spam, generic phrases like `"good app"`).
- **Failure Mode:** `ERR_SCHEMA_MALFORMED` or `EXCL_LOW_QUALITY_SHORT`.

### Stage 3: PRIVACY FILTER — In-Memory Before Persistence (`DETERMINISTIC`)
- **Purpose:** Remove sensitive PII *before* writing `SourceRecord` to SQLite/Postgres or dispatching prompts to Gemini.
- **Method:** Deterministic bounded regex patterns (NO unimplemented NER library assumed):
  - Phone numbers, emails, booking/order IDs, bounded unit/flat address patterns, and explicit salutation/partner-attribution names.
- **Boundary:** Immediately computes `rawContentSha256` checksum on the raw string and **discards the unsanitized raw buffer from memory**. Only `sanitizedContent` is persisted.

### Stage 4: OCCURRENCE LOGGING & ANALYTICAL DEDUPLICATION (`DETERMINISTIC`)
- **Purpose:** Log every captured platform appearance cleanly while preventing analytical double-counting.
- **Processing Logic:** Compute salted SHA-256 `contentHash` over normalized `sanitizedContent`.
  - If no `SourceRecord` matches `contentHash`: create canonical `SourceRecord` (`isDuplicate = false`) AND create `SourceOccurrence`.
  - If a `SourceRecord` already matches `contentHash`: link a **new `SourceOccurrence`** row preserving the new `sourceId`, `sourceUrl`, `externalRecordId`, `collectionRunId`, `publishedAt`, `collectedAt`, and `authorPseudonym` (no cross-platform author matching). Flag duplicate occurrence telemetry cleanly without destroying provenance!

### Stage 5: SCOPE & RELEVANCE TRIAGE (`DETERMINISTIC` + `AI_CANDIDATE` Triage)
- **Purpose:** Classify each record into `domainScope`:
  - `URBAN_COMPANY_SPECIFIC`: Directly concerns Urban Company.
  - `BROADER_HOME_SERVICES_CONTEXT`: General home-service habits/local vendors/competitors (kept as contextual lane only).
  - `OUT_OF_SCOPE`: Partner/supply complaints (`EXCL_PARTNER_SUPPLY`), bot-wall HTML dumps (`EXCL_ANTI_BOT_BLOCKED`), or non-target promos (`EXCL_INSTAHELP_OUT_OF_COHORT`).

### Stage 6: LANGUAGE PROCESSING (`DETERMINISTIC` + Optional Translation Gloss)
- **Purpose:** Identify language (`en`, `hi`, `hi-Latn`, `ta`, `te`, `other`).
- **Critical Invariant:** `SourceRecord.sanitizedContent` retains the original redacted language/Hinglish text untouched so character offsets remain valid; any translated gloss lives strictly in `normalizedEnglishText`.

### Stage 7: STRUCTURED EXTRACTION (`AI_CANDIDATE` vs. `DETERMINISTIC_FALLBACK`)
- **Purpose:** Produce structured candidate multi-label classifications, explicit relationship/repeat classifications, and quoted evidence spans.
- **Primary Engine:** Google Gemini 2.5 Flash (`gemini-2.5-flash`) via `@google/genai`, strict JSON output schema, temperature `0.1`.
- **Mandatory Output Fields:**
  - `domainScope`: `URBAN_COMPANY_SPECIFIC` | `BROADER_HOME_SERVICES_CONTEXT` | `OUT_OF_SCOPE`
  - `customerRelationshipType`: One of the 7 explicit relationship enum values (default `UNCLEAR_RELATIONSHIP` if unstated).
  - `reportedRepeatBehavior`: One of the 7 explicit behavioral enum values (default `NO_REPEAT_INFORMATION` unless explicitly reported).
  - `aspectClassifications`: Array of multi-label tags `{ dimensionKey, labelKey, aspectSentiment, exactQuote }` (`POSITIVE`, `NEGATIVE`, `NEUTRAL`, `MIXED`, `NOT_EXPRESSED`, `UNCLEAR`).
  - `repeatBlockerSeverity`: `1–5` ONLY when a repeat blocker or explicit refusal is observed; `null` if unknown.
  - `epistemicClaimBasis`: `DIRECT_OBSERVATION` | `AI_INTERPRETATION` | `UNKNOWN`.
- **Explicit Fallback Rule (`3A-R3-B`):**
  - If Gemini quota is exhausted, API key is absent, or HTTP 429 retries fail, execute local regex heuristics (`executeDeterministicFallback`).
  - Fallback outputs are stamped **`classificationSource = 'DETERMINISTIC_FALLBACK'`**, **`modelIdentifier = 'regex-fallback-v1'`**, **`confidenceScore = null`**, **`uncertaintyFlag = 'FALLBACK_DEGRADED'`**, and **`reviewStatus = 'REQUIRES_HUMAN_REVIEW'`**.
  - Fallback guesses are NEVER blended silently with Gemini outputs or treated as validated classifications.

### Stage 8: SCHEMA & RELATIONSHIP VALIDATION (`DETERMINISTIC`)
- **Purpose:** Enforce Zod schema validity, confirm every `labelKey` exists in active `ClassificationVersion`, and prevent invalid churn leaps (e.g., flag contradiction if `reportedRepeatBehavior = 'NO_REPEAT_INFORMATION'` yet explanation claims `"Customer churned"`).

### Stage 9: SPAN INTEGRITY VALIDATION (`DETERMINISTIC`)
- **Purpose:** Verify verbatim quotation existence:
  `sanitizedContent.slice(startOffset, endOffset) === exactText`
- **Explicit Boundary (`3A-R3-C`):** Passing Stage 9 proves ONLY that the quote string exists verbatim in the stored text (**Span Integrity**). It does **NOT** prove that the quote semantically justifies the assigned label or conclusion (**Claim Support** requires human review in Stage 11). Failed quotes are rejected (`OFFSET_MISMATCH_REJECTED`) and never displayed as verified spans.

### Stage 10: EVIDENCE GROUPING (`DETERMINISTIC` Tag-Tuple & Lexical Grouping)
> **Design Correction (`3A-R3-A`):** Replaced underspecified "dynamic ML clustering" with a transparent, auditable deterministic grouping engine suited to a focused zero-budget assignment corpus (~40–250 records).

- **Input Representation:** Grounded `RecordClassificationLabel` sets (`(domainScope, serviceCategory, frictionCategory, journeyStage)` tuples) + normalized non-stopword lexical tokens extracted from verified `EvidenceSpan.exactText`.
- **Algorithm / Grouping Method:**
  1. Partition strictly by `domainScope` (`URBAN_COMPANY_SPECIFIC` separate from `BROADER_HOME_SERVICES_CONTEXT`).
  2. Group records sharing `(serviceCategory, frictionCategory)` tuple.
  3. Sub-partition any oversized group ($> 15$ canonical records) by secondary tuple `(journeyStage)` or token Jaccard similarity ($\ge 0.25$) over span keywords.
- **Minimum Group Size:** $\ge 3$ unique `SourceRecord` entries (`isDuplicate = false`) backed by occurrences across $\ge 2$ distinct `Source` platforms.
- **Outlier Handling:** Records in groups with $< 3$ records or $< 2$ sources remain tagged **`UNGROUPED_OUTLIER`** and remain visible in the Exploratory view so rare edge cases or counterevidence are never hidden.
- **Group Naming & Review:** Default deterministic name format: `"[Service Category] — [Friction Label] ([Dominant Stage])"`. Optional Gemini title suggestion is strictly labeled `PROVISIONAL_AI_TITLE`. Final naming requires human editing/approval in Stage 11.
- **Evaluation Approach:** Group cohesion audited by `RESEARCHER_REVIEWER` during Stage 11 (`% records retained in group after human review` and `% ungrouped outliers`).
- **Failure Behavior:** Pure deterministic execution—cannot fail due to LLM outage or rate limits.

### Stage 11: HUMAN REVIEW GATE (`RESEARCHER_REVIEWED`)
- **Purpose:** Mandatory human checkpoint covering:
  1. Promoting candidate `SourceOccurrence` / `SourceRecord` items from `UNVERIFIED_PUBLIC_CANDIDATE` to `VERIFIED_PUBLIC` via the 6-point checklist.
  2. Auditing `AI_CANDIDATE` and `DETERMINISTIC_FALLBACK` labels + verifying semantic **Claim Support** on `EvidenceSpan` rows.
  3. Reviewing exploratory evidence groups, attaching counterevidence (`CONTRADICTS_THEME`), and triggering Promotion Gate to `VALIDATED_RESEARCH`.

### Stage 12: THEME VALIDATION & IMMUTABLE VERSIONING (`VALIDATED_RESEARCH`)
- **Purpose:** Locks human-approved themes into `VALIDATED_RESEARCH`, assigns multi-label `ThemeClassification` tags, snapshots `ThemeVersion` (`ACCEPTANCE`, `RENAME`, `MERGE`, `SPLIT`, `RETIREMENT`) with actor/timestamp/rationale, and pins `ThemeEvidence` to specific spans.

### Stage 13: INSIGHT SYNTHESIS (`AI_CANDIDATE` + `RESEARCHER_INTERPRETATION`)
- **Purpose:** Generates structured insights separating four epistemic compartments: `directObservationSummary`, `aiInterpretationSummary`, `researcherInterpretation`, and `unknownsAndLimitations`. Never claims 90-day cohort metrics from public reviews.

### Stage 14: OPPORTUNITY GENERATION & PRIORITIZATION (`RESEARCHER_REVIEWED`)
- **Purpose:** Formulates customer-side, zero-discount, zero-partner-supply-change product interventions scored with the preserved 5-factor model (`25% / 25% / 20% / 15% / 15%`). Concepts remain provisional until primary target-user MVP tests challenge and validate them.

### Stage 15: RESEARCH REPORT & INTERACTIVE COPILOT (`VALIDATED_RESEARCH` Grounded)
- **Purpose:** Produces audit-ready reports and powers the Guided Research Copilot:
  - Retrieval uses PostgreSQL Full-Text Search (`tsvector`/`tsquery` + structured filters; local SQLite `LIKE`/FTS5 fallback). Zero separate vector DB.
  - Copilot MUST explicitly return **`INSUFFICIENT_EVIDENCE`** when verified citations are absent/ambiguous, challenge unstated assumptions (e.g., assumed recall failure or unverified churn), cite supporting AND counterevidence spans, and label every statement (`OBSERVATION`, `INTERPRETATION`, `HYPOTHESIS`, `UNKNOWN`).

---

## 4. Rate Limiting, Quota Governance & Retry Rules (₹0 Constraint)

| Parameter | Gemini 2.5 Flash Free-Tier Spec | Status | Engine Client-Side Guardrail |
| :--- | :--- | :--- | :--- |
| **Requests Per Minute (RPM)** | Nominal 15 RPM *(subject to Google account quota verification)* | `PENDING_VERIFICATION` | Leaky-bucket client limiter capped at **10 RPM** (6s minimum spacing) |
| **Tokens Per Minute (TPM)** | Nominal 1M TPM | `PENDING_VERIFICATION` | Pre-request token estimator cap at **200k TPM** |
| **Requests Per Day (RPD)** | Nominal 1,500 RPD *(account-dependent)* | `PENDING_VERIFICATION` | Daily local counter cap; hard-stop at 80% threshold |
| **Paid Fallback / Auto-Billing** | **PROHIBITED** | `DECIDED` | Zero paid key or GCP billing card attached. HTTP 429 triggers backoff (3 retries: `2s, 4s, 8s` + jitter) $\rightarrow$ `DETERMINISTIC_FALLBACK` / `QUEUED_PENDING_QUOTA`. |
