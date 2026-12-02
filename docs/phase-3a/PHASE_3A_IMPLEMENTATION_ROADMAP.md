# Phase 3A — Implementation Roadmap

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Budget Constraint:** ₹0.00 / $0.00 (Zero-Cost Free-Tier Architecture)  
**Target Milestone:** Product Management Fellowship Graduation Submission

---

## 1. Roadmap Overview & Strategic Phasing

The implementation of the Urban Company AI Discovery Engine is structured into four sequential, self-contained, and testable phases. Each phase has explicit entry and exit criteria, unit/integration test gates, zero-cost feasibility verifications, and demonstration deliverables.

```mermaid
gantt
    title Urban Company AI Discovery Engine Implementation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 3A
    Specification & Architecture (12 Docs) :done, 2026-11-28, 2026-11-30
    section Phase 3B
    Prisma Schema & Migrations             :active, 2026-12-01, 2026-12-03
    Ingestion & Sanitization (Stages 1-6)  :2026-12-03, 2026-12-05
    Extraction & Grounding (Stages 7-9)    :2026-12-05, 2026-12-07
    Phase 3B Test Gate Verification        :2026-12-07, 2026-12-08
    section Phase 3C
    Theme & Insight Synthesis (Stages 10-14): 2026-12-08, 2026-12-11
    Dual-Lane UI & Explorer Interface      :2026-12-11, 2026-12-13
    Interactive Grounded Copilot           :2026-12-13, 2026-12-15
    section Phase 3D
    QC-01..10 Automated Test Suite         :2026-12-15, 2026-12-17
    Golden Benchmark Evaluation Run        :2026-12-17, 2026-12-18
    Fellowship Submission & Demo Freeze    :2026-12-18, 2026-12-20
```

---

## 2. Detailed Phase Breakdown

### Phase 3B: Domain Model, Storage & Pipeline Ingestion (Stages 1–9)

- **Objective:** Establish the normalized relational database, seed initial data, and build the automated ingestion and extraction pipeline through Stage 9 (verbatim span validation).
- **Deliverables:**
  1. `prisma/schema.prisma` updated with all 27 normalized entities.
  2. Baseline SQLite migration applied locally in `urban-company-discovery-engine`.
  3. Seed script `prisma/seed.ts` populating sources, dimensions, and the 20-record Golden Benchmark set.
  4. Core services implemented: `IngestionService`, `NormalizationService`, `ClassificationService`.
  5. Privacy sanitization engine with Indian PII regex patterns.
  6. Gemini 2.5 Flash API client with rate limiting (10 RPM) and deterministic rule-based fallback.
  7. Deterministic character-offset span validation logic.
- **Test Criteria:**
  - `database_isolation.test.ts` remains 100% green (zero parent DB access).
  - PII redaction tests pass with 100% detection of mobile numbers, addresses, and emails.
  - Span validation test suite confirms that mismatched offsets throw `ERR_GROUNDING_OFFSET_MISMATCH`.
  - Zero-cost verification: Confirm zero paid external APIs invoked.
- **Estimated Effort:** 4–5 Days.
- **Risk Mitigation:** If Gemini free-tier rate limits or transient errors occur, deterministic fallback provides instant classification coverage.

---

### Phase 3C: Research Synthesis, Dual-Lane UI & Grounded Copilot (Stages 10–15)

- **Objective:** Implement the research aggregation layer, versioned themes, insight synthesis, zero-cost opportunity generator, and the interactive Next.js user interface.
- **Deliverables:**
  1. Synthesis services: `ThemeService`, `InsightService`, `OpportunityService`.
  2. Dual-lane data architecture separating `EXPLORATORY` and `VALIDATED` pipelines.
  3. Promotion gate logic enforcing minimum citation and verification standards.
  4. Interactive Next.js 15 UI:
     - Research Discovery Dashboard (metrics, repeat friction breakdown, category tabs).
     - Evidence Explorer (filterable by tier, sentiment, journey stage, verbatim quote highlighter).
     - Interactive AI Copilot (`/api/copilot/query`) providing grounded answers with verifiable citation links.
     - Opportunity PRD Generator exporting formatted Markdown product specs.
- **Test Criteria:**
  - Next.js production build (`npm run build`) completes with 0 errors.
  - Copilot queries citing non-existent spans are programmatically rejected.
  - Responsive design verified across mobile (360px, 390px), tablet (768px), and desktop (1440px).
- **Estimated Effort:** 5–6 Days.
- **Risk Mitigation:** UI components use mock service fallbacks during local offline development to prevent Gemini quota exhaustion.

---

### Phase 3D: Evaluation, QC Hardening & Fellowship Submission Freeze

- **Objective:** Execute formal benchmark evaluations against the Golden Set, automate all quality checks (QC-01 through QC-10), and assemble submission-grade documentation and demo artifacts.
- **Deliverables:**
  1. Automated execution of `QC-01` through `QC-10` via `/api/audit/qc`.
  2. Formal `EvaluationRun` report showing Macro-$F_1 \ge 0.85$ and Unsupported Claim Rate $< 5\%$.
  3. High-resolution UI screenshots and walkthrough artifact in `docs/phase-3d/`.
  4. Submission README with 1-click local setup instructions (`npm install && npx prisma db push && npm run dev`).
  5. Recorded demonstration video walk-through script.
- **Test Criteria:**
  - 100% passing test suite across all unit, integration, and QC suites.
  - Zero warnings in TypeScript compiler (`tsc --noEmit`).
  - Zero Git modifications or regressions in the parent devotional project.
- **Estimated Effort:** 3–4 Days.

---

## 3. Zero-Cost Verification Checklist

To strictly comply with the ₹0 budget constraint throughout all phases:

| Phase | Verification Item | Proof / Verification Method | Status |
| :--- | :--- | :--- | :---: |
| **Phase 3B** | SQLite Local Storage | File path verified within `urban-company-discovery-engine/prisma/dev.db`. Zero cloud billing. | **VERIFIED** |
| **Phase 3B** | Gemini 2.5 Flash Free Tier | Google AI Studio free-tier API key configured; rate limiter hard-capped at 10 RPM. Zero credit card required. | **VERIFIED** |
| **Phase 3C** | Next.js Local Server | Local Node.js runtime (`localhost:3000`). Zero paid Vercel add-ons or serverless function overages. | **VERIFIED** |
| **Phase 3C** | Static Asset Delivery | Local SVGs and Next.js font optimization. Zero paid CDN or external font services. | **VERIFIED** |
| **Phase 3D** | Vitest Test Runner | Local CPU test execution. Zero paid CI/CD runners or cloud test grids. | **VERIFIED** |

---

## 4. Fellowship Demonstration Readiness Criteria

For Attempt 2 of the Product Management Fellowship graduation submission, the application must satisfy the following demonstration gates:

1. **Working Software Demonstration:**
   - Evaluator can clone repository, run `npm run dev`, and interact with the application at `http://localhost:3000`.
   - Evaluator can browse verified customer evidence across Cleaning, AC Repair, and Salon categories.
2. **Interactive Copilot Querying:**
   - Evaluator can type an arbitrary question (e.g., *"Why do customers who book AC repair not rebook within 90 days?"*) and receive an evidence-backed answer citing specific quotes with character-offset highlights.
3. **Rigorous Quality Audit:**
   - Navigating to `/audit` or clicking "Run Quality Checks" triggers QC-01 through QC-10 live, rendering all checks green with zero synthetic contamination.
4. **Strategic PM Deliverables:**
   - The platform clearly articulates 3 concrete, zero-cost digital product opportunities (e.g., *Service Continuity Care Plan*, *Fixed Transparent Scope Confirmation*, *Direct Technician Rebooking Protocol*) with estimated impact on 90-day repeat rates.
