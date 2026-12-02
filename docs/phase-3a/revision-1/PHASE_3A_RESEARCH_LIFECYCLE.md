# Phase 3A — Research Lifecycle Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-LIFE-3A-006-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R1`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Executive Summary & Research Governance Principles

The Urban Company Discovery Engine enforces strict separation between **automated pattern discovery** and **human-validated research conclusions**. Because unstructured public reviews are noisy, self-selected, and cannot directly measure Urban Company's internal 90-day repeat share, the research lifecycle protects against confirmation bias, synthetic leakage, and premature solution selection.

### Governing Principles
1. **Do Not Prematurely Pick Segment, Root Cause, or MVP:** Target customer segment, root cause, and MVP concept remain **OPEN / PROVISIONAL** until sufficient Urban Company-specific evidence and counterevidence justify selection.
2. **Primary Research Must Challenge, Not Confirm:** Primary interviews and target-user MVP tests (`GENUINE_INTERVIEW_NOTE`) are designed to falsify and nuance AI-discovered hypotheses—not cherry-pick confirmation.
3. **Preserve Uncertainty & Counterevidence:** Conflicting experiences (e.g., customers who experienced delays or higher pricing yet explicitly reported repeat bookings) are preserved alongside friction evidence at every level.
4. **Full Bidirectional Traceability:** Every conclusion maps down cleanly through spans to the exact verified source occurrence (`platform` + `sourceUrl`):
   $$\text{ProductOpportunity} \rightarrow \text{OpportunityEvidence} \rightarrow \text{ResearchInsight} \rightarrow \text{InsightEvidence} \rightarrow \text{ResearchTheme / ThemeVersion} \rightarrow \text{ThemeEvidence} \rightarrow (\text{EvidenceSpan} + \text{exact SourceOccurrence}) \rightarrow \text{SourceRecord} \rightarrow \text{Source}$$
5. **Primary Research Deliverable Separation:** The **5–6 genuine exploratory discovery interviews** (`DISCOVERY_INTERVIEW`) and **3+ genuine target-user MVP usability tests** (`MVP_USABILITY_TEST`) are tracked, tagged, and reported as completely separate research deliverables with distinct protocols and participants.

---

## 2. Two Orthogonal Lane Separation Dimensions

The system enforces two distinct separation axes across data and UI:

### 2.1 Verification & Maturity Lanes (`EXPLORATORY_DISCOVERY` vs `VALIDATED_RESEARCH`)

```mermaid
flowchart TD
    subgraph ExploratoryLane["LANE 1: EXPLORATORY DISCOVERY (Provisional / Unvalidated)"]
        E1["UNVERIFIED_PUBLIC_CANDIDATE & Deterministic Fallback Outputs"]
        E2["Unreviewed AI Candidate Classifications"]
        E3["Preliminary Evidence Groups & Candidate Themes"]
        E4["Contextual Broader Home-Services Evidence"]
        E1 --> E3
        E2 --> E3
        E4 -.->|Context Only| E3
    end

    subgraph HumanGate["MANDATORY HUMAN PROMOTION GATE"]
        G1{"Researcher Review Checklist\n1. All cited records are VERIFIED_PUBLIC or GENUINE_INTERVIEW_NOTE\n2. >= 3 unique Urban Company-specific records across >= 2 Sources\n3. Verbatim span integrity + Human Claim Support check\n4. Counterevidence actively searched & attached\n5. Repeat-behavior limitations respected (no fake churn leaps)"}
        G2["Lead Researcher Approval\nAuditEvent + ThemeVersion Snapshot"]
        G1 -->|Passes All 5| G2
    end

    subgraph ValidatedLane["LANE 2: VALIDATED RESEARCH (Decision-Grade Qualitative Intelligence)"]
        V1["Validated ResearchThemes + ThemeVersions"]
        V2["Evidence-Grounded ResearchInsights\n(Distinguishes Observation / AI / Researcher / Unknown)"]
        V3["Prioritized ProductOpportunities (5-Factor Model)"]
        V4["ResearchDecisions & Assignment Deliverables"]
    end

    E3 --> G1
    G2 --> V1
    V1 --> V2 --> V3 --> V4
    G1 -.->|Fails| Rejected["Rejected / Remains Exploratory / Insufficient Evidence"]
```

### 2.2 Domain Context Separation (`URBAN_COMPANY_SPECIFIC` vs `BROADER_HOME_SERVICES_CONTEXT`)

| Context Scope | Definition | Permitted Analytical Role | Strict Boundary |
| :--- | :--- | :--- | :--- |
| **`URBAN_COMPANY_SPECIFIC`** | Explicitly concerns Urban Company brand, app, booking, service, or support. | Primary driver for themes, validated insights, and opportunity scoring. | Cannot compute actual 90-day repeat percentage without internal transaction data. |
| **`BROADER_HOME_SERVICES_CONTEXT`** | General home-service habits, local alternatives, or competitors without Urban Company mention. | Explains underlying customer needs, seasonality, workarounds, and offline provider alternatives. | **Cannot independently validate Urban Company churn or repeat failures.** Tagged `CONTEXTUAL_EVIDENCE` only. |

---

## 3. Promotion Gate Criteria (`EXPLORATORY` $\rightarrow$ `VALIDATED`)

Automated promotion by confidence score or record count is **architecturally prohibited**. A theme transitions from `EXPLORATORY_DISCOVERY` to `VALIDATED_RESEARCH` ONLY when a `RESEARCHER_REVIEWER` signs off on all 5 criteria:

1. **Verified Provenance Eligibility:** Zero `SYNTHETIC_TEST_FIXTURE`, `RECONSTRUCTED_EXAMPLE`, or `UNVERIFIED_PUBLIC_CANDIDATE` records in validated citation counts. All citations are `VERIFIED_PUBLIC` or `GENUINE_INTERVIEW_NOTE`.
2. **Minimum Empirical Support & Multi-Source Diversity:** At least **3 unique canonical `SourceRecord` items** (`isDuplicate = false`) classified as `URBAN_COMPANY_SPECIFIC`, spanning **at least 2 distinct `Source` platforms** (verified via `SourceOccurrence`), so single-platform bias or syndicated cross-posts cannot create false volume.
3. **Span Integrity + Human Claim-Support Audit:** 100% of linked `EvidenceSpan` rows pass exact substring matching AND a human reviewer confirms each quote semantically supports the theme without misrepresenting customer relationship or repeat behavior.
4. **Counterevidence Consideration:** Researcher documents an active search for disconfirming cases (`CONTRADICTS_THEME` / `COUNTER_EVIDENCE`), attaching counterevidence spans where found or logging `"0 disconfirming cases found in [query scope]"` when absent.
5. **Non-Inflation & Repeat-Behavior Discipline:** Theme explicitly distinguishes reported friction from unmeasured 90-day repeat outcomes and separates direct observation from hypothesis.

---

## 4. Theme State Machine & Immutable Evolution History

Themes are dynamic, multi-dimensional entities (linked via `ThemeClassification` to multi-label `ClassificationLabel` records rather than forced into a single category or stage).

```mermaid
stateDiagram-v2
    [*] --> CANDIDATE : Evidence Grouping / Manual Draft (v1 created)
    CANDIDATE --> UNDER_REVIEW : Queued for Researcher Inspection
    UNDER_REVIEW --> VALIDATED : Promotion Gate Passed (ACCEPTANCE)
    UNDER_REVIEW --> REJECTED : Fails Provenance / Off-Scope (REJECTION)
    VALIDATED --> VALIDATED : New Evidence / Rename / Scope Refinement (VERSION_UPDATE)
    VALIDATED --> SPLIT_RETIRED : Split into Child Themes (SPLIT)
    VALIDATED --> MERGED_RETIRED : Absorbed into Target Theme (MERGE)
    VALIDATED --> RETIRED : Deprecated / No Longer Active (RETIREMENT)
    SPLIT_RETIRED --> [*]
    MERGED_RETIRED --> [*]
    REJECTED --> [*]
    RETIRED --> [*]
```

### Required Auditability on Every Transition (`ThemeVersion` + `AuditEvent`)
Historical evidence classifications and theme associations MUST remain 100% interpretable after taxonomy or theme changes—never silently rewrite history:
1. **Recorded Lifecycle Events:** `CREATION`, `ACCEPTANCE`, `REJECTION`, `RENAME`, `DEFINITION_UPDATE`, `MERGE`, `SPLIT`, `RETIREMENT`.
2. **Mandatory Version Metadata:** Every transition inserts an immutable `ThemeVersion` row recording:
   - `versionNumber` (sequential)
   - `changeType`
   - `previousVersionId`
   - `predecessorThemeIdsJson` / `successorThemeIdsJson` (preserving lineage across splits and merges)
   - `changedByUserId` (human actor) and UTC `createdAt` timestamp
   - `changeRationale` (explicit written justification)
   - `taxonomyVersionId` (preserving interpretation against historical `ClassificationVersion`)
3. **Version-Pinned Citations:** `ThemeEvidence` links `evidenceSpanId` directly to a specific `themeVersionId`, ensuring historical research decisions can always be reconstructed verbatim as they existed when approved.

---

## 5. Evidence-to-Insight-to-Opportunity Synthesis & Prioritization

### 5.1 Separating Epistemic Layers in Insights
Every `ResearchInsight` generated from validated themes MUST separate four fields cleanly:
1. `directObservationSummary`: Strictly what verified spans explicitly report.
2. `aiInterpretationSummary`: Pattern hypotheses proposed by Gemini 2.5 Flash (or marked absent if deterministic fallback).
3. `researcherInterpretation`: Human PM synthesis incorporating context and primary research challenges.
4. `unknownsAndLimitations`: What cannot be established (e.g., true 90-day cohort repeat share, unobserved offline alternatives).

### 5.2 Preserved 5-Factor Opportunity Prioritization Model
Every `ProductOpportunity` derived from validated `ResearchInsight` records is scored using the assignment's preserved weighted criteria (scale `1.0` to `5.0`, normalized `0–100` or `1–5` weighted total):
- **Severity:** `25%` (`0.25`)
- **Evidence Strength & Diversity:** `25%` (`0.25`) — *Must penalize single-source, low-$N$, or high counterevidence themes.*
- **Potential 90-Day Repeat Impact:** `20%` (`0.20`) — *Explicitly scored as a hypothesis requiring validation, never assumed certainty.*
- **Customer-Side Addressability:** `15%` (`0.15`) — *Zero discounts/pricing cuts, zero partner-supply/commission modifications.*
- **Assignment Feasibility:** `15%` (`0.15`) — *Buildable and testable with target users by December 13, 2026 at ₹0 cost.*

$$\text{Weighted Priority} = 0.25(\text{Severity}) + 0.25(\text{Evidence Strength \& Diversity}) + 0.20(\text{Potential 90-Day Repeat Impact}) + 0.15(\text{Customer-Side Addressability}) + 0.15(\text{Assignment Feasibility})$$

*Note:* During Phase 3A specification, no final customer segment, root cause, or MVP concept is pre-selected. Opportunity prioritization occurs only after authentic Urban Company evidence is collected, reviewed, and triangulated in Phase 3B/3C.

---

## 6. End-to-End Bidirectional Traceability Chain

```mermaid
sequenceDiagram
    autonumber
    actor Reviewer as Fellowship Evaluator / Lead PM
    participant UI as Discovery Engine UI
    participant Query as Traceability Service
    participant DB as Postgres / SQLite

    Reviewer->>UI: Inspects ProductOpportunity #OPP-UC-01
    UI->>Query: getFullTraceability(opportunityId)
    Query->>DB: Opportunity -> OpportunityEvidence -> EvidenceSpan
    Query->>DB: Opportunity -> ResearchInsight -> InsightEvidence -> EvidenceSpan
    Query->>DB: Insight -> ResearchTheme (ThemeVersion v2) -> ThemeEvidence -> EvidenceSpan
    Query->>DB: EvidenceSpan -> SourceRecord -> SourceOccurrence(s) -> Source
    DB-->>Query: Complete Trace Graph (Supporting + Counterevidence)
    Query-->>UI: Returns Verbatim Spans, Offsets, Relationship Tags, Source URLs & Audit Actor
```
