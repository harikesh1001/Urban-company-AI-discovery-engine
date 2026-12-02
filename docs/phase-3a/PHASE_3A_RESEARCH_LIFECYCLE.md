# Phase 3A — Research Lifecycle Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Methodology:** Continuous Evidence Grounding & Dual-Lane Research Governance

---

## 1. Executive Summary & Philosophy

In product management and behavioral research, machine learning often generates premature conclusions: broad generalizations based on a handful of unverified tweets or noisy customer feedback. To prevent unvetted AI hypotheses from influencing multimillion-rupee product roadmaps, the Urban Company Discovery Engine implements a rigorous, formalized **Research Lifecycle**.

### Fundamental Principles
1. **Separation of Discovery and Decision:** AI excels at rapid pattern exploration across thousands of unstructured feedback items, but only humans can validate business truth and evaluate risk. The system maintains two strictly separated research tracks: **Exploratory Discovery** and **Validated Research**.
2. **Complete Bidirectional Traceability:** Every strategic recommendation must form an unbroken chain of custody:
   $$\text{Product Opportunity} \longrightarrow \text{Research Insight} \longrightarrow \text{Research Theme} \longrightarrow \text{Evidence Span} \longrightarrow \text{Source Record} \longrightarrow \text{Public URL}$$
3. **Immutable Evolution:** Themes and insights evolve as new customer evidence arrives. Rather than mutating data in place, all synthesis entities are versioned with recorded rationale for splits, merges, and deprecations.

---

## 2. Dual-Lane Research Architecture

```mermaid
flowchart TD
    subgraph Lane1["LANE 1: EXPLORATORY DISCOVERY (Hypothesis-Generating)"]
        direction TB
        E1["Unstructured Public Feedback & Transcripts"] --> E2["Automated Clustering & Aspect Extraction"]
        E2 --> E3["Candidate Themes & Emergent Signals\n(Tagged: EXPLORATORY)"]
        E3 --> E4["Exploratory AI Copilot Queries & Brainstorming"]
    end

    subgraph PromotionGate["FORMAL HUMAN PROMOTION GATE"]
        direction TB
        G1{"Promotion Checklist Met?\n• ≥3 Verified Tier 1/5 Records\n• Cross-source triangulation\n• Verbatim span validation\n• 90-day repeat relevance"}
        G2["Lead Product Researcher Sign-Off"]
        G1 -->|Yes| G2
    end

    subgraph Lane2["LANE 2: VALIDATED RESEARCH (Decision-Grade)"]
        direction TB
        V1["Formal Research Themes (Tagged: VALIDATED)"] --> V2["Root-Cause Insights (90-Day Repeat Friction)"]
        V2 --> V3["Zero-Cost Digital Product Opportunities"]
        V3 --> V4["Product Requirement Documents (PRDs) & Roadmaps"]
    end

    E3 --> G1
    G2 --> V1
    G1 -.->|No / Reject| R1["Archived or Quarantined Conjectures"]
```

### Lane Comparison & Operating Rules

| Operating Dimension | Lane 1: Exploratory Discovery | Lane 2: Validated Research |
| :--- | :--- | :--- |
| **Primary Goal** | Fast signal detection, anomaly identification, hypothesis generation | Decision-grade product strategy, engineering prioritization |
| **Trust Level** | Preliminary / Machine-generated | High / Human-audited & Grounded |
| **Eligible Evidence Tiers** | Tier 1, Tier 2, Tier 5 | **Strictly Tier 1 and Tier 5 only** |
| **AI Freedom** | Open-ended exploration, speculative clustering | Strict JSON schemas, deterministic validation, 0 hallucination |
| **Audience** | Product Researchers, Data Scientists | VP of Product, Engineering Leads, Executive Stakeholders |
| **UI Presentation** | Amber banner, "Exploratory Candidate" tag | Emerald seal, "Validated Decision-Grade Research" |
| **Inclusion in PRD / Metrics** | **Prohibited** | **Mandatory** |

---

## 3. Promotion Gate Criteria

To transition a candidate theme from `EXPLORATORY` to `VALIDATED`, the engine enforces four programmatic and human gates:

```mermaid
flowchart LR
    A["Gate 1: Volume & Citation"] --> B["Gate 2: Cross-Source Diversity"]
    B --> C["Gate 3: Span Grounding"]
    C --> D["Gate 4: Strategic Repeat Impact"]
    D --> E["Researcher Formal Approval"]
```

### Gate Checklist Definitions

1. **Gate 1: Minimum Empirical Volume**
   - Must cite $\ge 3$ distinct, verified `SourceRecord` entries (Tier 1 `VERIFIED_PUBLIC` or Tier 5 `GENUINE_INTERVIEW_NOTE`).
   - Reconstructed examples (`Tier 3`) and synthetic fixtures (`Tier 4`) cannot count toward this total.

2. **Gate 2: Cross-Source Confirmation (Triangulation)**
   - The supporting evidence cannot originate from a single channel or single isolated day.
   - At least 2 distinct sources (e.g., Google Play Review + Twitter/X post, or App Store + 1:1 Consented Interview) must corroborate the friction pattern.

3. **Gate 3: Verbatim Grounding Integrity**
   - 100% of cited `EvidenceSpan` instances must be validated against `cleanedContent` with exact character offsets.
   - Zero hallucinated quotes or paraphrased summaries accepted as evidence spans.

4. **Gate 4: 90-Day Repeat Impact Relevance**
   - The theme must articulate a clear, direct mechanism blocking repeat service booking within 90 days.
   - Must fall within anchor cohort scope (Cleaning, Appliance Repair, Salon/Spa, Plumber/Electrician/Carpenter) and not represent an excluded edge case (InstaHelp, free redos, billing chargebacks).

---

## 4. Theme State Machine & Lifecycle Stages

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Automated Clustering
    DRAFT --> CANDIDATE : Minimum 3 records clustered
    CANDIDATE --> REVIEWED : Researcher audits evidence
    REVIEWED --> VALIDATED : Promotion gate passed
    REVIEWED --> REJECTED : Insufficient evidence / Off-topic
    VALIDATED --> VERSION_UPDATE : New evidence integrated
    VERSION_UPDATE --> VALIDATED : Version published
    VALIDATED --> SPLIT : Discovered distinct sub-frictions
    VALIDATED --> MERGED : Combined with related theme
    VALIDATED --> ARCHIVED : Problem resolved / Deprecated
    REJECTED --> [*]
    ARCHIVED --> [*]
```

### State Definitions

1. `DRAFT`: Newly surfaced clustering pattern from automated pipeline runs. Contains raw AI-suggested title and unverified record links.
2. `CANDIDATE`: Sufficient volume reached ($\ge 3$ records). Placed in the researcher's review queue.
3. `REVIEWED`: Researcher has reviewed the records, verified public URLs, and removed spurious spans.
4. `VALIDATED`: Approved through the Promotion Gate. Assigned `researchLane = 'VALIDATED'`. Visible to leadership and eligible for insight generation.
5. `REJECTED`: Fails validation criteria or represents partner-side supply friction rather than consumer experience.
6. `ARCHIVED`: Historical theme whose underlying friction has been resolved by a shipped product intervention or policy change.

---

## 5. Theme Evolution: Versioning, Splits, and Merges

Customer behavior changes over time. When new evidence arrives, existing themes must evolve without breaking historical citations in PRDs or evaluation logs.

### 5.1 Sequential Versioning (`ThemeVersion`)
Whenever a validated theme's title, description, or core evidence citations are modified:
1. The current state is preserved as an immutable `ThemeVersion` record (e.g., `v1`, `v2`).
2. An audit trail entry records `changedById`, `changeSummary`, and the exact timestamp.
3. Any active PRD referencing `ThemeVersion v1` retains its exact historical citation.

### 5.2 Theme Splits
When research reveals that a broad theme encompasses two distinct root causes (e.g., "Post-Service Cleaning Dissatisfaction" splitting into "Chemical Residue Odors" and "Incomplete Grout Scrubbing"):
1. The original theme is archived with reason `SPLIT_INTO_CHILDREN`.
2. Two new `ResearchTheme` records are instantiated with backlinks `parentThemeId = originalTheme.id`.
3. Existing evidence spans are re-attributed to the appropriate child themes.

### 5.3 Theme Merges
When two emergent exploratory clusters describe the same underlying friction (e.g., "Technician Demanded Cash Tip" and "Off-App Additional Payment Request"):
1. The primary theme absorbs the evidence spans of the secondary theme.
2. The secondary theme transitions to `ARCHIVED` with reason `MERGED_INTO_TARGET` and `mergedIntoThemeId = primaryTheme.id`.
3. A new `ThemeVersion` is generated for the primary theme documenting the merge.

---

## 6. End-to-End Bidirectional Traceability

The Urban Company Discovery Engine enforces end-to-end provenance traversal in both forward and reverse directions.

```mermaid
sequenceDiagram
    autonumber
    actor Exec as VP of Product / Fellowship Evaluator
    participant UI as Discovery Engine UI
    participant Service as Traceability Query Engine
    participant DB as Postgres / SQLite

    Exec->>UI: Clicks "Inspect Evidence" on Product Opportunity #OPP-03
    UI->>Service: getOpportunityLineage(opportunityId="OPP-03")
    Service->>DB: Fetch OpportunityEvidence -> ResearchInsight
    Service->>DB: Fetch InsightEvidence -> ResearchTheme (v2)
    Service->>DB: Fetch ThemeEvidence -> EvidenceSpan
    Service->>DB: Fetch EvidenceSpan -> SourceRecord -> Source
    DB-->>Service: Complete Graph Lineage
    Service-->>UI: Lineage Tree Payload
    UI-->>Exec: Displays Verbatim Quote, Character Offsets (Chars 142-210), Verified URL, and Auditor Signature
```

### The 6-Level Traceability Chain

1. **Level 6: Product Opportunity**  
   *Example:* Smart Service Continuity Care Plan (automated 60-day post-anchor deep-clean reminders based on home profile).
2. **Level 5: Research Insight**  
   *Example:* Customers intending to rebook cleaning within 90 days fail to do so because Urban Company treats home cleaning as an episodic emergency rather than a recurring maintenance schedule.
3. **Level 4: Research Theme (Version 2)**  
   *Example:* `THM-CLN-RECURRING-CARE`: Absence of post-service maintenance tracking creates friction for repeat bookings.
4. **Level 3: Evidence Span**  
   *Example:* Verbatim span: `"I wanted to book another deep clean after 2 months, but there was no history of what they cleaned or what products they used, so I forgot."` (Offsets: 84–215).
5. **Level 2: Source Record**  
   *Example:* `REC-GP-2026-0814`: Google Play Review, published 2026-08-14, authored by pseudonym `User_89df`. Verified Tier 1.
6. **Level 1: Source & Canonical URL**  
   *Example:* Google Play Store listing for Urban Company. Canonical URL verified via HTTPS handshake.
