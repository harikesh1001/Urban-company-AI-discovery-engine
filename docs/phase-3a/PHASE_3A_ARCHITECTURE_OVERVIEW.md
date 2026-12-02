# PHASE 3A — ARCHITECTURE OVERVIEW SPECIFICATION
## Urban Company Consumer Growth AI Discovery Engine
**Document ID:** `UC-ARCH-3A-001`  
**Version:** 1.0.0 (Specification Phase)  
**Status:** DRAFT SPECIFICATION (Strictly Read-Only / Zero Code Changes)  
**Authors:** Principal Product Engineer, AI Systems Architect, Data Architect, Senior Product Manager  
**Baseline Git Commit:** `a3a459e`

---

## 1. Executive Summary & Business Context

### 1.1 The Business Objective
The primary business objective of the Urban Company Consumer Growth assignment is:
> **Increase the percentage of customers who complete another service booking within 90 calendar days of a completed anchor booking.**

The assignment cohort definition is strictly preserved and mathematically non-negotiable:
1. **Cohort Entry Criterion:** A customer enters the cohort in their **anchor month** if and only if their **first completed booking** in that month falls into an eligible **core service category** (e.g. AC & Appliance Repair, Salon at Home, Home Cleaning, Plumbing/Electrician/Carpentry).
2. **Explicit Exclusions:** Quick-service / on-demand housekeeping ("InstaHelp") is explicitly **excluded** from cohort initiation.
3. **De-duplication:** Each customer is counted exactly once in their entry cohort.
4. **Anchor Timeline:** The completion timestamp of this anchor booking marks **Day 0** of that customer's **90-calendar-day measurement window**.
5. **Success Criterion (Repeat Booking):** A repeat is confirmed if and only if the customer completes **any subsequent eligible booking in any Urban Company category** within the 90-day window ($t_{\text{anchor}} < t_{\text{repeat}} \le t_{\text{anchor}} + 90\text{ days}$).
6. **Data Hygiene Exclusions:** Redos, warranty rework, dispute callbacks, and bookings resulting in 100% refund or chargeback are strictly **excluded** and do not qualify as repeats.

> [!IMPORTANT]
> **Strict Anti-Goal:** The discovery engine must **never** reinterpret this objective as general customer retention, daily app engagement (DAU), browsing intent, category search views, or simulated funnel progression. The engine's purpose is to investigate qualitative customer friction, identify structural barriers to repeat usage, and surface high-leverage product opportunities that directly influence the 90-day repeat decision.

### 1.2 Boundary Constraints & Guardrails
- **Cost Target:** **₹0 operating and infrastructure cost**. The architecture must run on verified free tiers (Supabase PostgreSQL Free Tier, Gemini 2.5 Flash Free Tier, local SQLite development fallback) with zero paid fallbacks and zero automatic billing escalation.
- **Intervention Boundaries:**
  - **No Pricing / Financial Engineering:** No discounts, promotional couponing, cashbacks, subscription tier discounting, or UC Plus fee manipulations.
  - **No Partner Supply Alterations:** No modifications to partner commission structures, professional payout algorithms, or labor-force management policies.
  - **Customer-Side Interventions Only:** Solutions must exist entirely within the consumer digital product surface (discovery, onboarding, post-service transparency, scheduling, diagnostics, rebooking triggers).
  - **Ethical Collection Boundaries:** Zero unauthorized scraping of logged-in user accounts, zero automated booking attempts, zero messaging of service partners, and zero penetration of private endpoints.

---

## 2. End-to-End System Architecture

The Urban Company AI Discovery Engine is architected as an evidence-grounded research intelligence platform. It systematically ingests public and researcher-provided customer feedback, strips PII, enforces deterministic quality checks, executes multi-dimensional extraction using Gemini 2.5 Flash, grounds claims in exact verbatim text spans, separates exploratory findings from validated research, and equips Product Managers with a guided research copilot.

```mermaid
flowchart TD
    subgraph DataSources["1. Permitted Data Ingestion Layer"]
        DS1["Apple App Store Reviews\n(iTunes RSS XML / Public JSON)"]
        DS2["Google Play Store Reviews\n(Public Scraped / Console Export)"]
        DS3["Public Community Discussions\n(Reddit, X/Twitter, YouTube Permitted)"]
        DS4["Researcher CSV / JSON Datasets\n(Anonymized Primary Interview Notes)"]
    end

    subgraph Normalization["2. Ingestion & Hygiene Gateway"]
        N1["URL Syntax & Protocol Validator\n(validateUrl: HTTPS Enforcement)"]
        N2["Domain Identification & Attribution\n(classifyDomainAttribution: 4 Tiers)"]
        N3["Salted HMAC Deduplication\n(computeContentHash: SHA-256)"]
        N4["Multi-Stage PII Sanitizer\n(sanitizePii: Names, Society, Phone, Email)"]
        N5["Language Identifier & Text Normalizer\n(detectLanguage: Indic / Hinglish / English)"]
    end

    subgraph StorageLayer["3. Normalized Storage (Supabase Postgres / Local SQLite)"]
        DB1[("SourceRecord / FeedbackRecord\n(Parent Conversation + Child Records)")]
        DB2[("EvidenceSpan\n(Exact Verbatim Substrings)")]
        DB3[("AIClassification\n(Multi-Label, Aspect Sentiment)")]
        DB4[("ResearchTheme & ThemeVersion\n(Supporting + Counter-Evidence)")]
        DB5[("GoldenSetRecord & EvaluationLog\n(20-Record Golden Benchmark)")]
    end

    subgraph AIEngine["4. AI Extraction & Classification Engine"]
        AI1["Gemini 2.5 Flash Adapter\n(Zero-Cost Free Tier, Strict JSON Schema)"]
        AI2["Multi-Dimensional Structured Classifier\n(Journey, Need, Behavior, Aspect Sentiment)"]
        AI3["Verbatim Span Grounding Validator\n(Exact Substring Concordance Assertion)"]
        AI4["Uncertainty & Ambiguity Flagger\n(Model Confidence + Abstention Reason)"]
    end

    subgraph DualLane["5. Dual-Lane Research Progression"]
        direction TB
        LANE1["EXPLORATORY DISCOVERY LANE\n• Unreviewed AI extractions\n• Emerging patterns & candidate themes\n• Labeled PROVISIONAL\n• Cannot support validated PM conclusions"]
        LANE2["VALIDATED RESEARCH LANE\n• Eligible researcher-verified records\n• Human-adjudicated classifications\n• Accepted themes with counterevidence\n• Basis for formal PM decision records"]
        LANE1 -- "Explicit Human Review & Approval Only" --> LANE2
    end

    subgraph ResearchCopilot["6. Guided PM Research Copilot"]
        CP1["Question Decomposition Assistant\n(Breaks PM queries into subquestions)"]
        CP2["Hybrid Retrieval Subsystem\n(Full-Text Search + Metadata Filter + Recency)"]
        CP3["Counter-Evidence & Gap Retriever\n(Actively surfaces disconfirming data)"]
        CP4["Evidence-Grounded Synthesis\n(Every claim links to cited record ID + span)"]
    end

    subgraph ProductOpportunities["7. Opportunity Scoring & Decision Engine"]
        OP1["5-Factor Opportunity Prioritization\n(Severity 25%, Evidence 25%, Repeat Impact 20%,\nAddressability 15%, Feasibility 15%)"]
        OP2["Research Decision Record\n(Exportable Markdown / CSV Audit Trail)"]
    end

    DataSources --> Normalization
    Normalization --> StorageLayer
    StorageLayer <--> AIEngine
    AIEngine --> DualLane
    DualLane --> ResearchCopilot
    ResearchCopilot --> ProductOpportunities
```

---

## 3. Subsystem Breakdown & Architectural Components

### 3.1 Ingestion & Source Verification Gateway
- **Ingestion Channels:** Supports iTunes RSS XML, Google Play public reviews, permitted Reddit threads, consumer complaint archives, and researcher CSV/JSON imports.
- **Verification Protocol:** Implements a 5-stage epistemic transition:
  $$\text{Discovered} \longrightarrow \text{Accessible} \longrightarrow \text{Retrieved} \longrightarrow \text{Usable} \longrightarrow \text{Verified}$$
  A source URL is never verified merely because its hostname is recognized or returns HTTP 200. Verification requires full content retrieval, verbatim concordance evaluation, and explicit researcher sign-off.
- **Historical Temporal Window:** Standardized 24-month horizon segmented into:
  - **Recent Window (0–6 Months):** Primary signal for post-service rebooking friction and current UX patterns.
  - **Supporting Window (7–12 Months):** Validates recurring structural issues across seasonal peaks (e.g. AC service summer rush).
  - **Historical Baseline (13–24 Months):** Contextual tracking of solved vs chronic issues.

### 3.2 Normalization, Privacy & Deduplication Engine
- **Conversation Threading:** Implements a parent-child conversation model. A parent container (`ConversationThread`) captures discussion metadata (thread title, platform, publication date, thread URL), while individual child items (`SourceRecord`) represent distinct review units or comments.
- **PII Protection:** Multi-pass sanitizer redacting Indian mobile numbers (`+91`), email addresses, bank accounts/UPI IDs, technician/customer names, and high-risk spatial identifiers (apartment numbers, society names, residential towers, street addresses).
- **Salted Cryptographic Deduplication:** Uses salted SHA-256 content hashes to detect duplicate feedback across multiple collection runs without creating cross-platform tracking risks.

### 3.3 AI Structured Extraction & Classification Subsystem
- **Provider Adapter:** Interfaces exclusively with Google Gemini 2.5 Flash via the official `@google/genai` SDK using verified free-tier limits (15 RPM / 1M TPM).
- **Deterministic Validation:** All model outputs are constrained by Zod schemas (`ClassificationOutputSchema`). Output parsing failures trigger structured fallback records with `status: "ERROR"`.
- **Epistemic Aspect-Level Sentiment:** Eliminates global sentiment scoring. Evaluates aspect-level categorical sentiment (`POSITIVE`, `NEGATIVE`, `NEUTRAL`, `MIXED`, `NOT_EXPRESSED`, `UNCLEAR`) directly attached to specific operational dimensions (e.g. Pricing Transparency, Technician Punctuality, Job Cleanliness).

### 3.4 Evidence Grounding & Verification Subsystem
- **Exact Verbatim Substring Grounding:** Every extracted claim, behavioral tag, or concern must reference an exact character substring (`EvidenceSpan`) present in the source text.
- **Anti-Hallucination Assertion:** If an AI model hallucinates a quote or rewrites customer wording, the verification engine rejects the span with `FAILED_CONTENT_MISMATCH`.

### 3.5 Dual-Lane Research Progression
- **Exploratory Discovery Lane:** Ingested and unreviewed AI outputs populate candidate clusters, emerging issues, and provisional hypotheses. Output cards display clear visual badges: `PROVISIONAL — EXPLORATORY ONLY`.
- **Validated Research Lane:** Contains strictly researcher-reviewed records, verified public evidence, accepted themes, and documented counterevidence.
- **Promotion Barrier:** Transition from Exploratory to Validated requires explicit researcher action. Automated promotion based on confidence scores or record volume is architecturally prohibited.

### 3.6 Guided PM Research Copilot
- **Guided Query Decomposition:** Deconstructs complex PM hypotheses (e.g. *"Why do first-time AC repair customers churn before 90 days?"*) into granular investigative subquestions.
- **Active Counterevidence Retrieval:** For every surfaced hypothesis, the copilot executes a dual query retrieving supporting customer quotes alongside contradictory statements (e.g. customers who successfully rebooked despite experiencing pricing friction).
- **Inspectable Source Linkage:** Every synthesized sentence includes clickable inline citations referencing the underlying record ID, source platform, and highlighted verbatim span.

### 3.7 Opportunity Scoring & Decision Engine
- **Formula Governance:** Enforces the canonical 5-factor growth prioritization formula:
  $$\text{Priority Score} = 0.25(\text{Severity}) + 0.25(\text{Evidence}) + 0.20(\text{Repeat Impact}) + 0.15(\text{Addressability}) + 0.15(\text{Feasibility})$$
- **Epistemic Discipline:** Missing evidence is scored as 1.0 (lowest confidence), never as neutral. All scores require qualitative justification and explicit PM override capability.

---

## 4. Architectural Evolution: Groww vs. Urban Company

The Urban Company discovery engine deliberately evolves beyond the legacy Groww codebase, correcting structural deficiencies and eliminating domain coupling:

| Architectural Dimension | Legacy Groww Prototype | Target Urban Company Engine | Reason for Architectural Shift |
| :--- | :--- | :--- | :--- |
| **Domain Model & Entities** | Flat feedback records with hardcoded SIP tenure stages (KYC, Month 12) | Normalized 27-entity relational schema supporting parent threads, child records, versioned themes, and golden benchmarks | Captures complex multi-service home journeys across distinct service categories (AC, Salon, Cleaning) |
| **Data Ingestion & Verification** | Hardcoded domain whitelist (`groww.in`); reachability conflated with verification | 4-tier domain attribution (`FIRST_PARTY`, `DISTRIBUTION`, `COMMUNITY`, `UNRECOGNIZED`); reachability strictly decoupled from verification | Prevents false verification of bot-blocked sources; cleanly accommodates first-party vs open-web external discussions |
| **Sentiment Analysis** | Single global sentiment polarity (Positive / Negative / Neutral) | Aspect-level categorical sentiment (`POSITIVE`, `NEGATIVE`, `NEUTRAL`, `MIXED`, `NOT_EXPRESSED`, `UNCLEAR`) | Global sentiment hides granular operational truth (e.g. customer loved technician skill but hated opaque spare-parts pricing) |
| **Research Workflow** | Single static view of AI-generated discoveries | Dual-lane research architecture (`EXPLORATORY` vs `VALIDATED`) with explicit human promotion gate | Ensures PM fellowship capstone submissions are grounded exclusively in human-verified evidence |
| **Theme Management** | Static, hardcoded array of 8 discoveries (`EIGHT_DISCOVERIES`) | Dynamic, versioned themes (`ResearchTheme`, `ThemeVersion`) tracking merge, split, rename, and evidence changes | Ensures longitudinal reproducibility and transparent change auditability |
| **Quality Check Framework** | Hardcoded imports; silent `PASS` on empty datasets; no `ERROR` status | Decoupled 10-check deterministic engine (`QC-01` to `QC-10`) with `ERROR`, `PARTIAL_PASS`, and strict counting | Eliminates false negatives and guarantees audit integrity on zero-record states |
| **Database Isolation** | Ambiguous `process.cwd()` resolving to parent project `prisma/dev.db` | Workspace root discovery + relative traversal assertions (`DatabaseIsolationError`) | Blocks accidental cross-talk with parent devotional database in local dev |
| **PM Interaction Mode** | Static scenario cards and simulated prototype assistant | Guided PM Research Copilot with question decomposition, counterevidence retrieval, and span citations | Provides authentic product management research tooling suitable for fellowship evaluation |

---

## 5. Technology Stack & Cost Profile

The architecture adheres strictly to the **₹0 target operating budget**:

```
[Technology Stack]
├── Frontend Framework     : Next.js 15 (App Router, Server Components + Client Islands)
├── UI & Styling           : Tailwind CSS v3.4 + Lucide React (Clean, Accessible, Theme-Neutral)
├── Language & Type Safety : TypeScript 5.7 (Strict Null Checks, 100% Type Coverage)
├── Local Database         : SQLite (Local Isolated Prisma Client at prisma/dev.db)
├── Cloud Database         : Supabase PostgreSQL (Free Tier: 500MB Storage, Direct SSL Connection)
├── ORM & Schema Engine    : Prisma ORM v6.4 (Zero-Migration Baseline; Generated Types)
├── AI Inference Engine    : Google Gemini 2.5 Flash via official @google/genai SDK (Free Tier)
├── Testing & QA           : Vitest v3.0 (Unit, Schema, Isolation, and Concordance Suites)
└── Hosting Target         : Vercel Isolated Deployment (Independent Project, Port 3002)
```

### Cost & Quota Defense Mechanisms
1. **Gemini Free-Tier Boundary:** Operates within 15 requests per minute (RPM) and 1,000,000 tokens per minute (TPM). Rate-limiting throttles requests client-side to 10 RPM to guarantee zero quota exhaustion.
2. **Zero Paid Fallback:** If Gemini API quotas are saturated or network errors occur, the engine halts gracefully, logs the error, and queues records for retry. Under no circumstance does it call paid fallback APIs.
3. **Database Storage Efficiency:** Free-tier 500MB on Supabase PostgreSQL accommodates over 150,000 normalized feedback records with structured classifications and evidence spans.
