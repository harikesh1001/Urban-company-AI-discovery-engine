# Phase 3A — Evidence & Provenance Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-EVID-3A-004-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R1` + Phase 3B Targeted Corrections)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Executive Summary & Epistemic Purpose

The Urban Company Consumer Growth AI Discovery Engine investigates qualitative customer friction, unmet needs, and self-reported decision factors within the **Urban Company Consumer Growth** problem space:

> **Business Metric:** Increase the percentage of customers who complete another service booking within 90 calendar days of a completed anchor booking in an eligible core category (excluding InstaHelp, redos, warranty rework, and 100% refunds).

To prevent unverified AI claims, synthetic contamination, or invalid causal leaps from corrupting product decisions, this specification defines:
1. **The 5 Evidence Tiers**, clarifying that tier labels indicate the *nature and specificity of evidence*, never an automatic guarantee of author truthfulness.
2. **Domain Scope Separation**, distinguishing Urban Company-specific evidence from broader home-services contextual evidence.
3. **Urban Company Repeat-Behavior Limitations & Explicit Taxonomies**, prohibiting invalid inference of 90-day repeat or churn outcomes from public reviews.
4. **Decoupled Source Verification**, separating automated technical accessibility checks from mandatory human researcher verification.
5. **Dual-Record Deduplication & Exact Occurrence Citation**, deduplicating analytical text while preserving every distinct `SourceOccurrence` URL, platform, and provenance record AND requiring every citation to resolve to an exact verified `SourceOccurrence`.
6. **Strict Separation of Discovery Interviews (5–6) vs. MVP Usability Tests (3+)**, enforcing distinct protocols, participant tracking, and reporting.
7. **The 24-Month Temporal Horizon** and governance rules for `RECONSTRUCTED_EXAMPLE` and `SYNTHETIC_TEST_FIXTURE`.

---

## 2. The 5 Evidence Tiers (Nature & Specificity)

Every stored record and `SourceOccurrence` carries an explicit `provenanceTier` (represented in code by `ProvenanceStatusEnum`). **Crucial epistemic rule:** An evidence tier describes the **origin, documentation status, and contextual specificity** of an artifact—it does **not** certify that the author's claims are objectively true or statistically representative.

```mermaid
flowchart TD
    subgraph EmpiricalEligible["Eligible for Validated Research (Subject to Relevance & Relationship Scope)"]
        T1["Tier 1: VERIFIED_PUBLIC\n(Genuine public source + researcher-verified authenticity, fidelity & UC relevance)"]
        T5["Tier 5: GENUINE_INTERVIEW_NOTE\n(Consented 1st-party target-user research; minimum consent metadata; redacted)"]
    end

    subgraph ExploratoryStaging["Exploratory Lane Only (Never Validated Metrics/Decisions)"]
        T2["Tier 2: UNVERIFIED_PUBLIC_CANDIDATE\n(Collected or syntactic URL candidate; not yet researcher-verified)"]
    end

    subgraph NonEmpirical["Strictly Non-Empirical (Excluded from Research Conclusions & Gold Accuracy)"]
        T3["Tier 3: RECONSTRUCTED_EXAMPLE\n(Researcher-authored illustrative composite; labeled non-empirical)"]
        T4["Tier 4: SYNTHETIC_TEST_FIXTURE\n(Test harness / pipeline validation fixtures only; e.g., SYN-01..SYN-20)"]
    end

    T2 -->|Mandatory Human Inspection & Promotion| T1
    T1 -->|Only when URBAN_COMPANY_SPECIFIC| ValidatedFindings["Validated Themes, Insights & Decisions"]
    T5 -->|Triangulation & Challenge| ValidatedFindings
    T1 -.->|When BROADER_HOME_SERVICES| ContextLane["Contextual Evidence Only\n(Needs / Workarounds, NOT UC Churn)"]
    T3 -.->|UI / Design Walkthrough Only| DesignDocs["Illustrative Personas"]
    T4 -.->|Automated Tests Only| CI["Vitest / Smoke Tests"]
```

### Detailed Tier Matrix

| Tier | Enum Identifier | Nature & Specificity Definition | Verification Requirement | Permitted Usage | Metric & Validation Eligibility |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | `VERIFIED_PUBLIC` | Publicly published feedback whose source URL/ID, content fidelity, publication context, and Urban Company vs contextual relevance have been **inspected and confirmed by a human researcher**. | **Mandatory human researcher inspection.** Automated HTTP 200 or hash match is insufficient. | Grounding validated themes, insights, opportunities, and genuine gold-set benchmarking (if labeled). | **YES** (Eligible for validated analysis; qualitative counts only—never computes 90-day repeat %). |
| **Tier 2** | `UNVERIFIED_PUBLIC_CANDIDATE` | Publicly sourced candidate record (including results of automated fetches, bot-blocked attempts with saved excerpt, or unreviewed CSV imports) not yet verified by a human. | Syntactic validation or automated capture only (`FAILED_BOT_CHALLENGE`, `UNVERIFIED_CANDIDATE`, etc.). | **Exploratory Discovery Lane only.** Visible to researchers locally in staging/review queues; blocked from read-only public demo views. | **NO** (Excluded from validated themes, insights, and gold metrics). |
| **Tier 3** | `RECONSTRUCTED_EXAMPLE` | Researcher-written composite illustration summarizing documented patterns for UX empathy or edge-case explanation. | Explicitly authored and labeled by researcher as non-empirical. | Conceptual UX walkthroughs and design explanation only. Visually stamped `RECONSTRUCTED — NON-EMPIRICAL`. | **NO** (Strictly excluded from empirical findings, counts, and validation). |
| **Tier 4** | `SYNTHETIC_TEST_FIXTURE` | Synthetic/mocked records created strictly for engineering tests, prompt format checks, schema validation, and UI verification (includes `SYN-01`..`SYN-20`). | Labeled `SYNTHETIC_TEST_FIXTURE` / `isDemo: true` or test-only seed. | Unit tests, pipeline smoke tests, fallback verification, and UI rendering tests. Visibly labeled `SYNTHETIC TEST FIXTURE`. | **NO** (Strictly excluded from customer claims, empirical discovery, and real gold-set accuracy). |
| **Tier 5** | `GENUINE_INTERVIEW_NOTE` | Structured notes from genuine 1:1 discovery interviews (`DISCOVERY_INTERVIEW`) or target-user MVP usability tests (`MVP_USABILITY_TEST`) under minimal consent metadata (`consentRecorded: true`). | Researcher-recorded session metadata; no signed PDF forms or participant PII persisted. | Qualitative depth, mechanism validation, challenging AI hypotheses, and MVP usability evaluation. | **YES** (Reported strictly in separate deliverables; never pooled with public reviews or mixed across interview vs usability counts). |

---

## 3. Orthogonal Domain Context Scope

Public evidence falls into two strictly separated contextual domains:

1. **`URBAN_COMPANY_SPECIFIC` (Primary Research Focus):**
   - Records explicitly mentioning or reporting experiences with Urban Company (or UrbanClap), its app, booking flow, pricing, professionals, or support.
   - Primary input for Urban Company-specific themes, insights, and opportunity validation.
2. **`BROADER_HOME_SERVICES_CONTEXT` (Contextual Evidence Lane):**
   - Records describing general home-service habits, local maids/electricians/salons, or competitor apps without direct Urban Company attribution.
   - **Permitted Role:** Explains baseline customer needs, seasonality, offline workarounds, price sensitivity, and why customers select alternative providers.
   - **Prohibition:** Must **never** be treated as proof of Urban Company dissatisfaction or Urban Company customer churn.

---

## 4. Urban Company Repeat-Behavior & Relationship Limitations

> [!CAUTION]
> **Critical Epistemic Boundary:** Public reviews, social threads, and app store comments **cannot** independently establish or calculate Urban Company's assignment metric (the 90-day post-anchor repeat booking share). Actual 90-day repeat share requires Urban Company internal longitudinal transaction logs (anchor booking timestamp, core category eligibility excluding InstaHelp, subsequent booking within 90 days, and exclusion of redos/warranties/refunds).

### 4.1 Prohibited Inferences from Public Feedback
Unless a person **explicitly states** the fact in their own text, neither the AI pipeline nor researchers may infer:
1. A customer's **anchor booking** or entry month cohort.
2. Whether a **completed subsequent booking** occurred.
3. A **90-day repeat outcome** (returning or failing to return within 90 days).
4. **Actual churn** (a negative 1-star review does not prove the user never booked again).
5. **Competitor switching** (complaining about price does not prove they switched to a local vendor unless explicitly stated).
6. **Absence of subsequent need** (silence or lack of follow-up mentions does not imply no need arose).

Whenever any of these are not explicitly reported, they MUST be classified as **unknown**.

### 4.2 Required Separation of Epistemic Statements
All research artifacts must explicitly distinguish four distinct layers:
1. **Actual Business Metric:** Company-internal cohort measurement of 90-day repeat share (unavailable in public data; explicitly marked `UNMEASURABLE_FROM_PUBLIC_EVIDENCE`).
2. **Explicitly Reported Behavior:** Verbatim customer statements about repeat usage, non-return, or alternative provider usage.
3. **Qualitative Explanations & Hypotheses:** Plausible friction mechanisms derived from customer feedback that *might* depress repeat booking.
4. **Unknown Behavior:** Unstated subsequent actions, timelines, or needs.

### 4.3 Explicit Customer Relationship Taxonomy (`customerRelationshipType`)
Every `SourceRecord` classification must assign exactly one relationship type:
- `CONFIRMED_UC_CUSTOMER`: Explicitly describes completing or booking a specific Urban Company service transaction.
- `UC_APP_OR_BRAND_MENTION_ONLY`: Mentions Urban Company app/brand/ads/UI without detailing a fulfilled service experience.
- `UC_SERVICE_EXPERIENCE_REPORTED`: Reports an Urban Company service experience (direct or household-reported) where booking ownership/completion details are partial.
- `GENERAL_HOME_SERVICES_EXPERIENCE`: Describes home services/maintenance in general without mentioning Urban Company.
- `COMPETITOR_OR_LOCAL_PROVIDER_EXPERIENCE`: Describes booking an offline neighborhood vendor or competing platform.
- `SERVICE_PROFESSIONAL_OR_PARTNER_EXPERIENCE`: Written from the supply/partner/technician perspective (payouts, penalties, partner app). Quarantined from consumer growth claims.
- `UNCLEAR_RELATIONSHIP`: Insufficient context to determine customer vs partner vs bystander relationship.

### 4.4 Explicit Reported Repeat-Behavior Taxonomy (`reportedRepeatBehavior`)
Every `SourceRecord` classification must assign exactly one behavioral status:
- `REPEAT_BOOKING_EXPLICITLY_REPORTED`: Customer explicitly states they have booked Urban Company multiple times or returned after an earlier booking.
- `EXPLICIT_NON_RETURN_REPORTED`: Customer explicitly states they stopped using Urban Company or will not book again.
- `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`: Customer explicitly states they used or switched to an offline technician, local maid/salon, or competitor.
- `SUBSEQUENT_NEED_REPORTED_PROVIDER_UNKNOWN`: Customer states a recurring need existed, without specifying which provider was chosen.
- `NO_SUBSEQUENT_NEED_REPORTED`: Customer explicitly mentions having no further need after a one-off job.
- `NO_REPEAT_INFORMATION`: Text describes a single service episode or app opinion with zero mention of future/past repeat behavior. *(Default for most reviews.)*
- `AMBIGUOUS_BEHAVIOR`: Conflicting or vague statements regarding return intent or past frequency.

---

## 5. Decoupled Verification Model & Collection Funnel

### 5.1 Resolving Automated vs. Researcher Verification
As established in baseline `src/lib/sourceVerification.ts`, **technical reachability is never content verification**.
- **Automated Checks CAN establish:** Syntactic URL validity (`validateUrl`), HTTPS protocol usage, platform classification (`identifySourcePlatform` / `classifyDomainAttribution`), live HTTP response (`REACHABLE_200`, `BLOCKED_BOT_CHALLENGE`, `FORBIDDEN_403`, `NOT_FOUND_404`), and token concordance against a captured snippet.
- **Automated Checks CANNOT establish:** Truthfulness, source authenticity, absence of spoofing/astroturfing, Urban Company relevance, or semantic claim support.
- **Hard Rule:** An automated HTTP 200 fetch or hash match **never promotes** a record from `UNVERIFIED_PUBLIC_CANDIDATE` to `VERIFIED_PUBLIC`. Only explicit **Researcher Inspection** promotes a record to `VERIFIED_PUBLIC`.

```mermaid
sequenceDiagram
    autonumber
    participant Collector as Stage 1-4 Collector / Importer
    participant Auto as Automated Verification Engine
    participant Staging as Exploratory Candidate Queue (Tier 2)
    actor Researcher as Human Product Researcher
    participant Audit as Tier 1 Verified Occurrence & Audit Store

    Collector->>Auto: Submit record + SourceOccurrence URL
    Auto->>Auto: Check URL syntax, HTTPS, Domain Tier, HTTP status
    Auto-->>Staging: Save as UNVERIFIED_PUBLIC_CANDIDATE\n(Status: UNVERIFIED_CANDIDATE or FAILED_BOT_CHALLENGE)
    Note over Staging: Blocked from Validated Lane & Public Read-Only Views
    Researcher->>Staging: Opens Local / Protected Candidate Queue
    Researcher->>Researcher: Inspects 6 Mandatory Criteria\n(Authenticity, Fidelity, Date, UC Scope, Relationship, Claim Support)
    alt All 6 Criteria Confirmed
        Researcher->>Audit: Promote SourceRecord & exact SourceOccurrence to VERIFIED_PUBLIC
    else Context Only / Reject / Unverified
        Researcher->>Audit: Keep Exploratory, Tag Contextual, or Exclude
    end
```

### 5.2 Mandatory 6-Point Researcher Inspection Checklist
Before promoting any `UNVERIFIED_PUBLIC_CANDIDATE` to `VERIFIED_PUBLIC`, the researcher must verify and log:
1. **Source Authenticity & Context:** The URL/platform identifier points to a genuine public forum/store listing and conversation context is understood.
2. **Content Fidelity:** Stored `sanitizedContent` faithfully reflects the original public text (allowing only documented PII redaction tokens).
3. **Publication Date & Relevance:** Publication date (where exposed by platform) is accurate and mapped to the temporal window (or marked `UNKNOWN_DATE`).
4. **Urban Company Scope:** Confirms whether the text genuinely concerns Urban Company (`URBAN_COMPANY_SPECIFIC`) vs `BROADER_HOME_SERVICES_CONTEXT`.
5. **Customer Relationship Support:** Confirms the assigned `customerRelationshipType` and `reportedRepeatBehavior` are strictly evidenced by the text without ungrounded churn inference.
6. **Semantic Claim Support:** Confirms any extracted or cited `EvidenceSpan` actually supports the proposed analytical tag or theme interpretation.

---

## 6. Deduplication vs. Exact `SourceOccurrence` Citation Resolution

> [!IMPORTANT]
> **Critical Architectural Rule (`3A-R2` & Phase 3B Correction):** Analytical deduplication MUST NOT erase distinct source occurrences, AND every research citation must resolve unambiguously to the exact verified `SourceOccurrence`.

A single review or complaint may be syndicated or cross-posted (e.g., identical text on MouthShut and Twitter/X, or collected across multiple runs).
1. **Analytical Text Record (`SourceRecord`):** Keyed by normalized SHA-256 `contentHash` (non-unique index). Duplicate analytical copies link via `isDuplicate` / `canonicalRecordId` so theme counts never double-count identical complaints.
2. **Source Occurrences (`SourceOccurrence`):** A 1-to-many child table preserving **every distinct appearance** with its own `sourceId` (platform), `collectionRunId`, `externalRecordId`, `sourceUrl`, `platformMetadataJson`, `publishedAt`, `collectedAt`, `verificationStatus`, and source-scoped `authorPseudonym`.
3. **Exact Occurrence Citation Resolution Invariant:** Every citation stored in `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and returned by the Research Copilot MUST hold BOTH `evidenceSpanId` AND **`sourceOccurrenceId`**, resolving directly to the exact verified `SourceOccurrence` (including original platform name and canonical `sourceUrl`) even when content is deduplicated.
4. **No Cross-Platform Identity Matching:** Never attempt to link `authorPseudonym` values across different platforms (e.g., matching a Reddit handle to a Play Store name).

---

## 7. Separation of Primary Research Deliverables (`DISCOVERY_INTERVIEW` vs. `MVP_USABILITY_TEST`)

| Deliverable Dimension | Deliverable A: Customer Discovery Interviews (5–6 Genuine Users) | Deliverable B: Target-User MVP Usability Tests (3+ Genuine Users) |
| :--- | :--- | :--- |
| **Core Purpose** | Uncover real-world service experiences, non-repeat mechanisms, workarounds, expectations, and disconfirming patterns challenging AI discovery findings. | Validate whether a concrete customer-side digital MVP concept/prototype is usable, clear, trustworthy, and addresses a verified need without friction. |
| **Recruitment Timing** | **Immediate (Starts Dec 1 in parallel with Phase 3B)**; interviews executed Dec 2–8. | **Starts Dec 8–11** once validated insights & concrete prototype probes exist. |
| **Participant Separation** | Distinct cohort/sessions focused on past home-service history (no MVP concept pitching). | Distinct testing sessions (ideally distinct participants, or explicitly separated session records with zero reuse of discovery counts as MVP test counts). |
| **Research Protocol** | Open-ended, non-leading past-behavior discovery guide. | Task-based think-aloud usability protocol testing specific product flows. |
| **Data Model Tagging** | `Source.sourceKey = 'DISCOVERY_INTERVIEW'`, `provenanceTier = 'GENUINE_INTERVIEW_NOTE'`, `primaryResearchType = 'DISCOVERY_INTERVIEW'`. | `Source.sourceKey = 'MVP_USABILITY_TEST'`, `provenanceTier = 'GENUINE_INTERVIEW_NOTE'`, `primaryResearchType = 'MVP_USABILITY_TEST'`, linked via `OpportunityEvidence` (`evidenceRole = 'MVP_USER_TEST_OBSERVATION'`). |
| **Reporting Separation** | Reported in **Customer Discovery Interview Synthesis** (`N = 5–6`). | Reported in **MVP Usability Validation Summary** (`N >= 3`). Never pooled to inflate a single combined count. |

---

## 8. 6-Stage Ingestion & Filtering Funnel (Deterministic Pre-AI + Verification)

1. **Stage 1: COLLECTED** — Receive raw payload + occurrence metadata; record `SourceCollectionRun`. Reject schema errors (`ERR_SCHEMA_MALFORMED`).
2. **Stage 2: SANITIZED & CLEANED** — Apply Unicode NFKC normalization and deterministic regex PII scrubbing *in memory before persistence* (`[PHONE_REDACTED]`, `[EMAIL_REDACTED]`, bounded `[UNIT_REDACTED]`, contextual `[NAME_REDACTED]`). Reject short/spam text via `checkRecordCompleteness` (`< 15` chars, repetitive spam, generic phrases). Discard unsanitized raw PII buffer immediately.
3. **Stage 3: OCCURRENCE LOGGED & ANALYTICALLY DEDUPLICATED** — Compute `contentHash` (`computeContentHash`). If hash exists on an existing `SourceRecord`, attach a new `SourceOccurrence` preserving its URL/metadata/timestamps rather than discarding provenance; flag analytical duplicate count cleanly.
4. **Stage 4: TECHNICAL VERIFICATION (CANDIDATE GENERATION)** — Run `validateUrl`, `classifyDomainAttribution`, and HTTP reachability if applicable. Store under `UNVERIFIED_PUBLIC_CANDIDATE` with explicit status (`UNVERIFIED_CANDIDATE`, `FAILED_BOT_CHALLENGE`, `FAILED_HTTP_ERROR`, `NOT_APPLICABLE`). **No auto-promotion to Tier 1.**
5. **Stage 5: RELEVANCE & RELATIONSHIP TRIAGE** — Separate consumer-relevant feedback from partner/supply complaints (`EXCL_PARTNER_SUPPLY`), spam/bot-wall dumps (`EXCL_ANTI_BOT_CHALLENGE`), and non-core scope (e.g., InstaHelp-only). Separate `URBAN_COMPANY_SPECIFIC` from `BROADER_HOME_SERVICES_CONTEXT`.
6. **Stage 6: RESEARCHER AUDIT & PROMOTION** — Human inspection promotes genuine public Urban Company/contextual records & exact `SourceOccurrence` rows to `VERIFIED_PUBLIC` and verifies verbatim `EvidenceSpan` character offsets and semantic claim support.

---

## 9. 24-Month Temporal Horizon & Non-Empirical Governance

Because service policies, app UX, and pricing formats change over time, collected public records are contextualized across a **24-month window** (anchored to `publishedAt` when known; records missing `publishedAt` are labeled `DATE_UNKNOWN` and cannot dominate current priority):
- **0–6 Months (Recent Active Window):** Weight `1.0` — Primary signal for current product UX and active service friction.
- **7–12 Months (Supporting Window):** Weight `0.6` — Corroborates recurring seasonal dynamics (e.g., summer AC surges).
- **13–24 Months (Historical Context):** Weight `0.25` — Longitudinal comparison only; cannot solely justify a current roadmap item.
- **> 24 Months:** Excluded from active discovery weighting (`ARCHIVED_HISTORICAL`).

**Non-Empirical Governance:**
- **`SYNTHETIC_TEST_FIXTURE` (`SYN-01`..`SYN-20`):** Exists solely for unit tests, schema verification, UI tests, and fallback smoke testing. Never counts in empirical theme totals or genuine evaluation accuracy.
- **`RECONSTRUCTED_EXAMPLE`:** Explicitly labeled `RECONSTRUCTED — NON-EMPIRICAL` and excluded from empirical counts.
- **Public Read-Only Production Isolation:** Public read-only queries strictly filter `provenanceTier IN ('VERIFIED_PUBLIC', 'GENUINE_INTERVIEW_NOTE')` AND `domainScope = 'URBAN_COMPANY_SPECIFIC'` for Urban Company claims.
