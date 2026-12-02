# Phase 3A — Architecture Overview Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-ARCH-3A-001-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R3`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`  
**Hard Assignment Deadline:** **December 13, 2026, 3:59 PM IST**

---

## 1. Business Objective, Metric Boundaries & Research Principles

### 1.1 Business Objective & Strict Cohort Definition
The Urban Company Consumer Growth objective is:
> **Increase the percentage of customers who complete another service booking within 90 calendar days of a completed anchor booking.**

Assignment cohort rules (strictly preserved):
1. **Cohort Entry:** Anchor month = month of customer's first completed booking in an eligible core category (excluding **InstaHelp**).
2. **Anchor Timeline:** Anchor booking completion timestamp = Day 0 of a **90-calendar-day** window.
3. **Repeat Definition:** Any completed subsequent eligible booking in **any Urban Company category** within 90 calendar days ($t_{\text{anchor}} < t_{\text{repeat}} \le t_{\text{anchor}} + 90\text{ days}$).
4. **Exclusions:** Redos, warranty rework, and 100% refunds are excluded.

### 1.2 Explicit Metric & Inference Limitations
- **What Public Data CANNOT Do:** Public app reviews and community discussions **cannot** calculate Urban Company's 90-day repeat share, cannot reconstruct anchor booking cohorts, and cannot infer unstated churn, competitor switching, or lack of subsequent need.
- **What This Engine DOES:** Investigates *explicitly reported* customer friction, decision factors, expectations, workarounds, and service experiences; surfaces qualitative hypotheses; and challenges those hypotheses with counterevidence, **5–6 genuine exploratory customer discovery interviews** (`DISCOVERY_INTERVIEW`), and **3+ genuine target-user MVP usability tests** (`MVP_USABILITY_TEST`, tracked and reported separately).
- **Non-Premature Selection:** The engine MUST NOT pre-select a single customer segment, root cause (e.g., assuming "recall failure"), or MVP solution prior to evidence review.

### 1.3 Intervention & Operating Guardrails
- **Budget:** **₹0 infrastructure and AI operating cost** (Single Prisma PostgreSQL provider on Supabase Free Tier after Step-1 connectivity check, Gemini 2.5 Flash Free Tier, zero paid fallback, zero billing escalation).
- **Deployment Protection Model:** Public Vercel deployment is **strictly read-only (`READ_ONLY_PUBLIC_MODE=true`)** with researcher administration kept local/protected—eliminating custom multi-role auth overhead and public write risks.
- **Customer-Side Digital Interventions Only:** No discounts, pricing cuts, couponing, or membership fee engineering; no modifications to partner commissions or supply-side worker payouts; no artificial demand generation.
- **Workspace Isolation:** Completely separated codebase and database (`urban-company-discovery-engine/`) protecting the parent devotional application (`grad 1/`) and its backup snapshot.

---

## 2. Revised System Architecture Diagram

```mermaid
flowchart TD
    subgraph Intake["1. Public & Primary Research Intake"]
        I1["Public UC Sources\n(Google Play, App Store, Reddit, X, Consumer Forums)"]
        I2["Broader Home-Services Context\n(Contextual Habits & Offline Alternatives)"]
        I3["Primary User Research\n(Consented 1:1 Interviews & >=3 Target-User MVP Tests)"]
    end

    subgraph SanitizationGateway["2. Deterministic Hygiene & Privacy Gateway"]
        H1["Unicode Normalize + Completeness Check"]
        H2["In-Memory PII Sanitizer\n(Bounded regex; discard unsanitized raw buffer BEFORE DB write)"]
        H3["Occurrence Logger + Deduplicator\n(Preserve every SourceOccurrence URL/date; group canonical hash)"]
        H4["Automated URL & Reachability Check\n(Produces UNVERIFIED_PUBLIC_CANDIDATE ONLY)"]
    end

    subgraph DataStore["3. Normalized Storage (Local SQLite / Supabase Postgres — No Vector DB)"]
        D1[("SourceRecord + SourceOccurrence\n(PII-free canonical text + preserved multi-source provenance)")]
        D2[("EvidenceSpan + Multi-Label Tags\n(Verbatim offsets + Relationship & Repeat Behavior Enums)")]
        D3[("ThemeClassification + ThemeVersion\n(Dynamic Multi-Label Themes & Full Mutation History)")]
        D4[("GoldenSet & EvaluationLog\n(Genuine Public Gold Set Segregated from Synthetic Fixtures)")]
    end

    subgraph ProcessingEngine["4. Hybrid Processing & Grouping"]
        P1["Gemini 2.5 Flash Adapter\n(Free Tier 10 RPM Guardrail; Strictly Tagged AI_CANDIDATE)"]
        P2["Deterministic Rule Fallback\n(Explicitly Tagged DETERMINISTIC_FALLBACK; Human Review Mandatory)"]
        P3["Span Integrity + Tag-Tuple Grouping\n(>=3 unique records, >=2 sources; UNGROUPED_OUTLIER preserved)"]
    end

    subgraph DualLanes["5. Orthogonal Research Governance"]
        L1["EXPLORATORY DISCOVERY\n• Unverified candidates & fallback\n• Contextual broader home-services\n• Provisional groupings"]
        L2["VALIDATED RESEARCH\n• Researcher-inspected VERIFIED_PUBLIC & GENUINE_INTERVIEW_NOTE\n• Human claim-support verified\n• Active counterevidence attached"]
        L1 -- "6-Point Verification & 5-Gate Human Promotion ONLY" --> L2
    end

    subgraph CopilotAndDecision["6. FTS Copilot & 5-Factor Prioritization"]
        C1["Postgres FTS + Structured Filter Retrieval\n(Dual supporting + counterevidence query)"]
        C2["Grounded Copilot\n(Separates Observation / Interpretation / Hypothesis / Unknown;\nReturns INSUFFICIENT_EVIDENCE when ungrounded)"]
        C3["5-Factor Opportunity Prioritization\n(Severity 25%, Evidence 25%, Repeat Impact 20%, Addressability 15%, Feasibility 15%)"]
    end

    Intake --> SanitizationGateway --> DataStore
    DataStore <--> ProcessingEngine --> DualLanes --> CopilotAndDecision
```

---

## 3. Baseline Implementation Reality Check (What Exists vs. Target)

To avoid confusing specification with implementation:

| Subsystem | Status as of Dec 1, 2026 (`a3a459e`) | Target Milestone |
| :--- | :--- | :--- |
| **Workspace & DB Isolation (`src/lib/db.ts`)** | `IMPLEMENTED_AND_VERIFIED` (12 passing unit tests) | Preserved |
| **URL & Attribution Taxonomy (`src/lib/sourceVerification.ts`)** | `IMPLEMENTED_AND_VERIFIED` (existing tests pass) | Extend with researcher promotion route |
| **Decoupled QC Engine (`src/lib/quality_checks.ts`)** | `IMPLEMENTED_AND_VERIFIED` (QC-01..10 tested) | Align field checks to revised schema |
| **Deduplication & Basic PII (`src/lib/deduplication.ts`)** | `IMPLEMENTED_AND_VERIFIED` (email/phone/account scrub) | Upgrade for bounded address & occurrence flow |
| **19-Model MVP Schema (subset of 31-entity conceptual design)** | **SPECIFIED ONLY** (`prisma/schema.prisma` still holds legacy Groww SQLite tables) | Phase 3B Step 1 (Dec 1–2) |
| **Gemini 2.5 Flash Adapter & Fallback Labeling** | **SPECIFIED ONLY** (`@google/genai` installed; client not wired) | Phase 3B Step 3 (Dec 4–5) |
| **Read-Only Public Guard & Route Handlers (`/api/*`)** | **SPECIFIED ONLY** (only `src/app/page.tsx` shell exists; no custom multi-role auth built) | Phase 3B Step 4 / 3C (Dec 5–8) |
| **Evidence Explorer, Theme UI & FTS Copilot** | **SPECIFIED ONLY** | Phase 3C (Dec 7–10) |
| **5–6 Discovery Interviews + 3+ MVP Usability Tests + Genuine Gold Set** | **NOT YET COLLECTED / EXECUTED** *(Recruitment starts Dec 1 in parallel)* | Parallel Dec 1–11 |

---

## 4. Preserved Architectural Pillars

1. **PostgreSQL (`Supabase Free Tier`) as Single Prisma Provider** (verified in Phase 3B Step 1; no parallel SQLite application schema).
2. **PostgreSQL FTS + Structured Filters** first (no separate vector database or embeddings initially).
3. **Gemini 2.5 Flash Free-Tier-First** with strict client-side throttling and zero paid fallback.
4. **5-Factor Opportunity Scoring Formula** (`25% Severity + 25% Evidence Strength & Diversity + 20% Potential 90-Day Repeat Impact + 15% Customer-Side Addressability + 15% Assignment Feasibility`).
5. **Parent Devotional Project Preservation** untouched in `grad 1/`.
