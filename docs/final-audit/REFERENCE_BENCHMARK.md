# Phase 1 — Reference Project Benchmark

**Audit Date:** 2026-12-07  
**Workspace:** `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine`

---

## 1. Reference Archive Availability Inspection

An explicit file-system check of `/Users/harikesh/Downloads/*.zip` and `/Users/harikesh/Downloads/grad 1` was performed before evaluation:

- **Not present in workspace or Downloads (cannot be inspected directly):**
  - `AI-Powered-Discovery-Engine-main.zip`, `AI-powered-discovery-engine-Deeksha-main.zip`, `Discovery-Engine-main.zip`, `DiscoverEngine-main.zip`, `Public-Conversation-Analysis-Engine-main.zip`, `ai_engine_final-main.zip`, `INDmoney-Ai-Discovery-engine--main.zip`, `indmoney-sip-discovery-engine-main.zip`, `groww-sip-discovery-main.zip`, `groww-sip-discovery-engine-main.zip`, `groww-sip-retention-nextleap-main.zip`, `Groww-AI-Discovery-Engine-main.zip`, `Groww-SIP-GR-1-main.zip`, `NextLeap_GraduationProject_SIP-main.zip`, `NEXTLEAP_GRAD_PROJECT_groww_SIP_research-main.zip`, `NextLeapProj_Groww-main.zip`, `sip-discovery-engine-main.zip` (and `(1)`–`(5)`), `sip-drop-off-lens-main.zip`
  - Individual candidate archives: `rohit.zip`, `akarshita.zip`, `chirag].zip`, `pranathi.zip`, `mrigank.zip`, `ameena 2.zip`, `ameena 2(1).zip`, `ameena git.zip`, `ameena git(1).zip`
- **Available and inspected in workspace:**
  - `docs/strategy/BENCHMARK_GAP_ANALYSIS.md` (prior codebase benchmark against Rohit Lens, Myntra Discovery Engine, SIP Drop-off Lens, and INDmoney/Groww patterns)
  - `docs/research/phase-6/GITHUB_IMPLEMENTATION_REVIEW.md`
  - `docs/product/OPPORTUNITY_DECISION_REPORT.md`, `docs/research/phase-2b/AI_ADJUDICATION_REPORT.md`, `docs/research/phase-2b/CUSTOMER_EXPERIENCE_INTELLIGENCE.md`

*Per strict audit rules, only inspected artifacts and our own verified codebase are evaluated below; unaccessible `.zip` archives are not claimed as reviewed.*

---

## 2. 16-Dimension Evaluation Against Verified Benchmark Patterns

| # | Dimension | What Our Project Implements (`VERIFIED`) | Material Gap / Weakness | Smallest Appropriate Correction |
|---|---|---|---|---|
| 1 | Product strategy & business problem | Clear 90-day repeat-booking objective (`OverviewSection.tsx`, `OPPORTUNITY_DECISION_REPORT.md`) | Earlier sidebar hid `Customer Journey` & `Research Coverage` | Restore full 10-module IA so the strategy narrative is complete |
| 2 | Business metric decomposition | Distinguishes brand recall, category awareness, availability, price, convenience, habit, and whether a need occurred (`CUSTOMER_EXPERIENCE_INTELLIGENCE.md`, `copilot.ts`) | Silence (`4,256` records) must stay clearly framed as non-observed rather than churn | Keep explicit denominator & silence disclosures in Overview, Journey, and Copilot |
| 3 | Customer segment selection | Repeat home-service & appliance-care households (`324` AC/appliance, `771` cleaning, `247` repair, `180` multi-category) | No unsupported demographic claims | Preserve evidence-backed segment framing in `OpportunitiesSection.tsx` |
| 4 | Research methodology & source diversity | `8,674` occurrences (`6,491` Google Play, `2,179` App Store, `4` Reddit); `533` excluded (`251` InstaHelp) | `4` Reddit rows & unavailable geo metadata should not show empty/zero KPI cards | Suppress zero KPIs; keep source limitations in `EvaluationQualitySection.tsx` |
| 5 | Evidence quality, traceability, provenance | `8,489` verbatim `EvidenceSpan`s with source URLs; `12` synthetic scenarios strictly isolated | `EvidenceLibrarySection.tsx` needed direct sidebar access restored | Restore `Evidence Explorer` in sidebar / `Evidence Collection` |
| 6 | Ingestion, normalization, deduplication, privacy | SHA-256 deduplication (`3,569` duplicate links across `5,105` unique records), PII sanitization | None material; preserve existing pipeline | Keep `EvidenceCollectionSection` & `ResearchCoverageSection` aligned |
| 7 | AI classification & research synthesis | `4,572 / 4,572` (`100%`) classified (`640` Gemini + `89` fallback + `3,843` offline) | Overview should present combined `Automated Classification: 4,572` | Keep combined headline KPI + detailed provenance in Evaluation |
| 8 | Theme & insight quality | Live `/api/themes/suggest` returns 8 clusters with negative vs. positive splits & verbatim quotes | Must auto-load without manual trigger | Already auto-loads; verify denominators match `4,572` |
| 9 | Counterevidence & alternative explanations | `1,868` `NONE_OR_PRAISE` / positive signals surfaced in Themes & Copilot | Must remain prominent in Opportunity & Journey views | Preserve counterevidence blocks in Themes, Copilot, and Strategy |
| 10 | Opportunity prioritization & decision rationale | `52/55` Home Care Companion vs. `39/55` Warranty Fast-Track vs. `35/55` Pre-Visit Pricing across 4 sensitivity views | Keep AI-assisted scoring distinct from validated demand | Explicitly labeled in `OpportunitiesSection.tsx` |
| 11 | AI accountability, limitations, evaluation | `150` `AIReview` adjudications (`75` Accept, `73` Correct, `2` Reject) + explicit `0` `HumanReview` disclosure | `ResearchCoverageSection` still had `Human-Reviewed Records: 0` row | Replace zero KPI cards with contextual limitation notes |
| 12 | PRD & solution differentiation | `OpportunitiesSection.tsx` maps research findings -> Companion pillars & proposed metrics | Needs consistent navigation from Overview & Strategy | Restored in 10-module IA |
| 13 | Consumer product usability (`/companion`) | 3-tab mobile app (`Home`, `My Home`, `AI Companion`), 4 guided scenarios (desktop 2-col + mobile collapsible) | Verify every scenario target & bounding box in live browser | Run browser verification across all 6 viewports |
| 14 | Technical architecture & reliability | Next.js 15, Prisma/PostgreSQL, `125` unit tests, zero-cost deterministic fallbacks | `analytics.ts` & `discoverySynthesis.ts` lack short-TTL caching | Add 60s server-side TTL cache (`PERFORMANCE_AUDIT.md`) |
| 15 | Performance & deployment quality | Vercel deployment working; previously generated new preview URLs each deploy | Stable domain `urban-company-discovery-engine-beta.vercel.app` behind by 2 days | Optimize APIs & promote verified release to `beta` alias |
| 16 | Presentation readiness & evidence docs | Research reports complete; final audit docs missing | Required `docs/final-audit/*.md` deliverables | Create all 6 `docs/final-audit/` artifacts |
