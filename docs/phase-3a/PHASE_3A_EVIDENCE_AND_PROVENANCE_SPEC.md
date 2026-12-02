# Phase 3A — Evidence & Provenance Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Applicability:** All Ingestion, Processing, Research Synthesis, and UI Display Layers

---

## 1. Executive Summary & Purpose

The Urban Company Consumer Growth AI Discovery Engine operates under a strict principle: **No insight or product opportunity may be asserted without verifiable, auditable empirical provenance.** 

In customer experience and repeat-rate research, ungrounded LLM hallucinations or synthetic feedback masquerading as genuine customer voice lead to catastrophic product failures. This specification establishes:
1. The **5-Tier Provenance Hierarchy**, delineating verified public data, unverified public candidates, reconstructed archetypes, synthetic test fixtures, and first-party user research.
2. The **6-Stage Ingestion and Filtering Funnel**, with explicit gate criteria and machine-readable rejection codes.
3. The **24-Month Temporal Weighting Window**, reflecting urban service lifecycle changes.
4. The **Reconstructed Example Governance Policy**, preventing synthetic contamination of empirical conclusions.
5. The **Researcher Verification Workflow**, establishing human accountability for evidence promotion.

---

## 2. The 5-Tier Provenance Hierarchy

Every evidence item, raw quote, span, and source record stored in the engine must be tagged with exactly one provenance tier. This tier determines where and how the evidence may be utilized across the platform.

```mermaid
flowchart TD
    subgraph EmpiricalEvidence["Empirical Research Evidence (Eligible for Findings)"]
        T1["Tier 1: VERIFIED_PUBLIC\n(Public URL verified, raw hash verified, zero PII)"]
        T5["Tier 5: GENUINE_INTERVIEW_NOTE\n(1st-party user research, consent on file, redacted)"]
    end

    subgraph StagingCandidates["Candidate Staging (Requires Human Review)"]
        T2["Tier 2: UNVERIFIED_PUBLIC_CANDIDATE\n(Public URL exists, content unverified / pending)"]
    end

    subgraph IllustrativeAndTesting["Non-Empirical (Excluded from Quantitative Metrics)"]
        T3["Tier 3: RECONSTRUCTED_EXAMPLE\n(Documented pattern synthesis, explicitly labeled)"]
        T4["Tier 4: SYNTHETIC_TEST_FIXTURE\n(Unit/integration test data, pipeline verification only)"]
    end

    T1 -->|Grounds| Synthesis["Validated Research Themes & Insights"]
    T5 -->|Grounds| Synthesis
    T2 -->|Review Gate| T1
    T3 -.->|Illustrative Only| Education["UX Walkthroughs & Design Personas"]
    T4 -.->|Test Harness| CI["CI / CD Automated Test Pipeline"]
```

### Detailed Tier Definitions

| Tier ID | Tier Name | Definition & Ingestion Criteria | Permitted Usage | UI Badge / Treatment | Metric Inclusion |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | `VERIFIED_PUBLIC` | Publicly published text from recognized public domains (App Store, Play Store, Google Maps, Twitter/X, Reddit, MouthShut, Consumer Forums). Verified by automated HTTPS fetch or researcher validation. Exact content hash on record. | Core quantitative metrics, theme grounding, insight synthesis, executive reports. | Solid Emerald Badge: `VERIFIED PUBLIC EVIDENCE` with clickable source URL link. | **YES** (100% weight) |
| **Tier 2** | `UNVERIFIED_PUBLIC_CANDIDATE` | Ingested via public search or batch submission with a valid syntactic URL, but raw content fetch failed, was gated, or has not yet undergone researcher verification. | Exploratory discovery lane only. Visible to researchers with audit warning. | Amber Outline Badge: `UNVERIFIED CANDIDATE (PENDING REVIEW)`. | **NO** (Excluded from validated metrics until promoted) |
| **Tier 3** | `RECONSTRUCTED_EXAMPLE` | Composite narrative synthesizing multiple documented public patterns to illustrate an edge case or complex customer journey. Explicitly authored by researchers. | Educational UX personas, conceptual walk-throughs, design team problem framing. | Purple Striped Badge: `RECONSTRUCTED ARCHETYPE (NON-EMPIRICAL)`. | **NO** (Strictly excluded from all research metrics) |
| **Tier 4** | `SYNTHETIC_TEST_FIXTURE` | Programmatically generated strings or mock JSON payloads created exclusively for Vitest, Next.js build verification, or load testing. | Unit tests, mock API handlers, regression testing. | High-contrast Red Badge: `SYNTHETIC TEST FIXTURE (INTERNAL ONLY)`. | **NO** (Strictly excluded; purgeable in production) |
| **Tier 5** | `GENUINE_INTERVIEW_NOTE` | Direct transcript or structured notes from recorded 1:1 user research interviews conducted by the product team. Verified consent documentation and full PII redaction. | Qualitative depth analysis, behavioral root-cause triangulation, validated themes. | Blue Solid Badge: `1ST-PARTY USER RESEARCH (CONSENTED)`. | **YES** (Qualitative grounding; weighted separately) |

---

## 3. Ingestion and Filtering Funnel

Raw data enters the platform through automated collectors or structured research uploads. To prevent garbage ingestion, records must pass through a 6-stage sequential funnel.

```mermaid
flowchart LR
    S1[1. COLLECTED] -->|Syntax & Schema Check| S2[2. CLEANED]
    S2 -->|SHA-256 Content Hash| S3[3. DEDUPLICATED]
    S3 -->|URL & Accessibility Gate| S4[4. VERIFIED]
    S4 -->|Offset Character Slicing| S5[5. GROUNDED]
    S5 -->|Quality & Relevance Gate| S6[6. INCLUDED]

    S1 -.->|Reject| R1[Exclusion: MALFORMED]
    S2 -.->|Reject| R2[Exclusion: OFF_TOPIC / LANGUAGE]
    S3 -.->|Reject| R3[Exclusion: DUPLICATE_CONTENT]
    S4 -.->|Hold| R4[Hold: UNVERIFIED_TIER_2]
    S5 -.->|Reject| R5[Exclusion: UNGROUNDED_SPAN]
    S6 -.->|Exclude| R6[Exclusion: PARTNER_ONLY / LOW_SIGNAL]
```

### Funnel Stage Specifications

1. **Stage 1: COLLECTED**
   - **Input:** Raw JSON/CSV payload from public API, scraper batch, or manual submission.
   - **Checks:** Mandatory fields present (`rawContent`, `sourceKey`, `collectedAt`).
   - **Rejection Reason:** `ERR_SCHEMA_MALFORMED`.

2. **Stage 2: CLEANED**
   - **Processing:** Strip HTML tags, remove carriage returns, normalize Unicode whitespace, execute regex-based PII redaction (phones, flat/society names, emails).
   - **Checks:** Content length must be between 20 characters and 10,000 characters. Language detected must be English or Hinglish/Hindi.
   - **Rejection Reason:** `ERR_CONTENT_TOO_SHORT`, `ERR_UNSUPPORTED_LANGUAGE`.

3. **Stage 3: DEDUPLICATED**
   - **Processing:** Generate canonical `contentHash = SHA-256(cleanedContent.trim().toLowerCase())`.
   - **Checks:** Query database for existing `contentHash`. If exists, increment duplicate reference count on original record and abort ingestion.
   - **Rejection Reason:** `ERR_DUPLICATE_CONTENT`.

4. **Stage 4: VERIFIED**
   - **Processing:** Check `canonicalUrl`. If recognized first-party or certified public domain, verify HTTPS response and domain classification via `src/lib/sourceVerification.ts`.
   - **Outcome:** If URL returns HTTP 200 and matches content hash, assign Tier 1 (`VERIFIED_PUBLIC`). If URL fails or was submitted without online validation, assign Tier 2 (`UNVERIFIED_PUBLIC_CANDIDATE`).

5. **Stage 5: GROUNDED**
   - **Processing:** Extract sentiment, friction, and journey spans.
   - **Checks:** Verify that `cleanedContent.slice(startOffset, endOffset) === exactText`. Verify offset bounds are within `[0, cleanedContent.length]`.
   - **Rejection Reason:** `ERR_GROUNDING_OFFSET_MISMATCH`.

6. **Stage 6: INCLUDED (Core Research Corpus)**
   - **Checks:** Record must discuss customer-side experiences within Urban Company core categories (Cleaning, AC/Appliance, Electrician/Plumber/Carpenter, Women's Salon/Spa, Men's Grooming). 
   - **Exclusion Filters:**
     - `EXCL_PARTNER_ONLY`: Driver/partner complaints about payouts, commissions, onboarding, or app glitches (not customer growth).
     - `EXCL_COMPETITOR_ONLY`: Exclusively discusses competitors (NoBroker, Housejoy, local shops) without Urban Company comparison.
     - `EXCL_LOW_QUALITY`: Gibberish, single emoji, or non-actionable complaints (e.g., "bad service" with no detail).
     - `EXCL_ANTI_BOT_CHALLENGE`: Contains scraping CAPTCHA, Cloudflare block text, or login splash strings.

---

## 4. Exclusion Codes & Audit Registry

Every rejected or deferred record is written to `SourceCollectionRun.filterReasonCounts` using standard machine-readable codes:

| Exclusion Code | Description | Action Taken |
| :--- | :--- | :--- |
| `EXCL_PII_BREACH` | Contains unredactable high-risk sensitive data (credit card, government ID, raw phone). | Record permanently deleted; hash recorded in suppression list. |
| `EXCL_PARTNER_SUPPLY` | Feedback from service professionals (partner app issues, earnings, supply penalties). | Quarantined to Partner Operations holding table; excluded from consumer growth. |
| `EXCL_ANTI_BOT_BLOCKED` | Scraping target returned 403, Cloudflare challenge, or login wall. | Flagged in `SourceCollectionRun.failureReason`; zero synthetic bypass attempted. |
| `EXCL_DUPLICATE_CROSS_POST` | Identical text syndicated across multiple review aggregators. | Clustered under single primary `SourceRecord` with cross-posted URLs recorded. |
| `EXCL_IRRELEVANT_CATEGORY` | Deals with non-core experiments or sunset categories (e.g., InstaHelp quick tasks, fitness). | Tagged as `IRRELEVANT_CATEGORY` and archived. |
| `EXCL_UNGROUNDED_CLAIM` | LLM attempted to extract a theme without verbatim supporting text in the source record. | Classification rejected; logged in `EvaluationResult` as unsupported claim. |

---

## 5. The 24-Month Temporal Analysis Window

Urban Company's service marketplace changes rapidly: pricing structures, warranty policies, service partner training standards, and app interfaces evolve quarterly. Therefore, evidence weighting is strictly calibrated against the temporal window.

```mermaid
timeline
    title 24-Month Evidence Temporal Horizon
    13 to 24 Months Ago : Historical Baseline (Weight 0.25) : Structural systemic issues, multi-year friction patterns
    7 to 12 Months Ago : Supporting Evidence (Weight 0.60) : Medium-term policy shifts, category adoption curves
    0 to 6 Months Ago : Primary Active Evidence (Weight 1.00) : Current app release, active pricing, immediate repeat blockers
```

### Weighting & Recency Rules

1. **Primary Recency Tier (0 – 6 Months):**
   - **Weight:** $1.00$
   - **Role:** Direct driver of current product priorities and opportunity scoring. All active product opportunities must cite at least 60% of their supporting evidence from this tier.
2. **Supporting Recency Tier (7 – 12 Months):**
   - **Weight:** $0.60$
   - **Role:** Confirms persistent customer behaviors and verifies whether previous operational interventions succeeded or failed.
3. **Historical Baseline Tier (13 – 24 Months):**
   - **Weight:** $0.25$
   - **Role:** Serves as longitudinal context. Used strictly to observe structural, multi-year repeat friction (e.g., seasonal AC servicing cycles). Cannot be the sole justification for a new feature.
4. **Out of Horizon (> 24 Months):**
   - Automatically archived and excluded from all active discovery synthesis.

---

## 6. Reconstructed Example Policy

To ensure high-fidelity UX prototyping and design team empathy without compromising academic or scientific integrity, Reconstructed Examples (`Tier 3`) are permitted under strict governance:

### Governance Constraints
1. **Never Mixed with Empirical Data:** Reconstructed examples are stored with `provenanceTier = 'RECONSTRUCTED_EXAMPLE'`. They are queried through distinct repository methods and are never returned by aggregate statistical endpoints (`/api/analytics/repeat-metrics`).
2. **Visual Differentiation:** In the UI, every reconstructed item is rendered in a distinctive purple/gray card with a prominent banner:
   > ⚠️ **RECONSTRUCTED ARCHETYPE — ILLUSTRATIVE ONLY**  
   > *This composite scenario synthesizes public customer feedback patterns for design empathy. It is not an individual customer record and is excluded from quantitative calculations.*
3. **Prohibition in Opportunity Feasibility:** An opportunity cannot be justified based on Reconstructed Examples alone. Every opportunity must have valid Tier 1 or Tier 5 grounding.

---

## 7. Researcher Verification Workflow

To promote a record from `UNVERIFIED_PUBLIC_CANDIDATE` (Tier 2) to `VERIFIED_PUBLIC` (Tier 1), a qualified researcher must complete the following 4-step audited workflow.

```mermaid
sequenceDiagram
    autonumber
    actor R as Lead Researcher
    participant UI as Discovery Engine UI
    participant S as Source Verification Engine
    participant DB as System Database (Audit Log)

    R->>UI: Selects Tier 2 record for verification
    UI->>S: Triggers automated URL health & SSL check
    S-->>UI: Returns HTTP 200, TLS 1.3 Valid, Domain Recognized
    R->>UI: Inspects raw content vs live public page
    R->>UI: Validates character offsets for extracted evidence spans
    R->>UI: Confirms zero unredacted PII is present
    R->>UI: Clicks "Approve & Promote to Tier 1"
    UI->>DB: Updates provenanceTier = 'VERIFIED_PUBLIC'
    UI->>DB: Records AuditEvent(VERIFY_RECORD, actorUserId, timestamp)
    DB-->>UI: Confirmation & Emerald Badge applied
```

### Researcher Verification Checklist

Before promotion, the researcher must check all boxes in the verification modal:
- [ ] **Public Accessibility:** URL is publicly viewable without authentication or paywalls.
- [ ] **Content Fidelity:** Ingested text is an authentic, non-paraphrased representation of the public post.
- [ ] **PII Redaction:** No customer names, phone numbers, apartment numbers, or partner identifiers remain.
- [ ] **Temporal Validity:** Publication date is verified and within the 24-month analysis window.
- [ ] **Span Grounding:** All extracted spans accurately highlight verbatim text with valid character offsets.
