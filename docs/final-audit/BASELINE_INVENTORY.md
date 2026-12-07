# Phase 0 — Baseline Inventory

**Audit Date:** 2026-12-07  
**Branch:** `checkpoint/claude-handoff-20261202`  
**Latest Verified Commit:** `38f9b6c` (`feat: complete final data audit, repair Copilot, and add scenario-based Companion walkthrough`)  
**Remote:** `origin/checkpoint/claude-handoff-20261202` (`https://github.com/harikesh1001/Urban-company-AI-discovery-engine.git`)  
**Vercel Project:** `harilin001-8903s-projects/urban-company-discovery-engine`  
**Stable Production Alias:** `https://urban-company-discovery-engine-beta.vercel.app` (currently pointing to `urban-company-discovery-engine-hnj1lhzth.vercel.app`, 2d old — pending promotion after this audit)  
**Latest Preview Deployment:** `https://urban-company-discovery-engine-mf6g8xyys.vercel.app`

---

## 1. Application Architecture & Routes

- **App Router Pages**:
  - `/` (`src/app/page.tsx`) — Customer Experience Intelligence Discovery Engine
  - `/companion` (`src/app/companion/page.tsx`) — Home Care & Recovery Companion (consumer mobile-first app)
- **Discovery & Analytics API Routes**:
  - `/api/health`, `/api/audit/qc`, `/api/analytics`, `/api/collect`, `/api/records`, `/api/records/[id]/verify`, `/api/classify`, `/api/classify/batch`, `/api/classifications/[id]/review`, `/api/classifications/bulk-review`, `/api/themes`, `/api/themes/suggest`, `/api/questions`, `/api/insights`, `/api/journey`, `/api/opportunities`, `/api/experiments`, `/api/evaluation`, `/api/evaluation/sample`, `/api/copilot`
- **Companion API Routes**:
  - `/api/companion/profile`, `/api/companion/services`, `/api/companion/checklists`, `/api/companion/planner`, `/api/companion/ask`, `/api/companion/analytics`

---

## 2. Verified Database Baseline (PostgreSQL / Supabase)

| Entity / Metric | Verified Count | Scope / Notes |
|---|---:|---|
| Unique `SourceRecord`s | 5,105 | Non-synthetic canonical records (`533` excluded, including `251` InstaHelp) |
| Eligible empirical records | 4,572 | `VERIFIED_PUBLIC`, `isExcludedFromAnalysis=false`, `isTombstoned=false` |
| `SourceOccurrence`s | 8,674 | `6,491` Google Play, `2,179` Apple App Store, `4` Reddit |
| `EvidenceSpan`s | 8,489 | Verbatim character-offset spans from eligible empirical records |
| `AIClassification`s | 4,572 | `640` `AI_CANDIDATE`, `89` `DETERMINISTIC_FALLBACK`, `3,843` `OFFLINE_HEURISTIC` (`100%` coverage) |
| `AIReview` (AI Adjudication) | 150 | `75` `ACCEPT`, `73` `CORRECT`, `2` `REJECT` (`0` `INSUFFICIENT_EVIDENCE`) |
| Synthetic test scenarios | 12 | Isolated via `SYNTHETIC_TEST_FIXTURE`; excluded from all empirical totals |
| `HumanReview` | 0 | No human researcher review performed |
| `GoldenSetRecord` | 0 | No human-labeled benchmark set persisted |
| `EvaluationRun` | 0 | No formal precision/recall/F1 run against human ground truth |
| `ResearchTheme` / `ProductOpportunity` / `ResearchExperiment` | 0 / 0 / 0 | Synthesis & prioritization stored in documented reports & live aggregation (`/api/themes/suggest`) |

---

## 3. Baseline Gaps Identified for This Audit

1. **Removed Discovery Engine Sidebar Destinations**: Previous pass removed `Research Coverage`, `Evidence Explorer`, and `Customer Journey` from the sidebar (`WorkspaceShell.tsx`) when consolidating navigation. These existing modules must be restored into the 10-module structure without re-introducing zero-count badges.
2. **Zero-Value Suppression Audit**: Check all remaining cards/charts/badges across `ResearchCoverageSection`, `EvidenceCollectionSection`, `EvidenceLibrarySection`, `EvaluationQualitySection`, and `OverviewSection` for any `0`, `0.0%`, or `0 / total` KPIs (e.g., `Human-Reviewed Records: 0` in `ResearchCoverageSection.tsx`, `occurrences: 0` for `SYNTHETIC_HARNESS`, `Unreviewed evidence` / `0` badges).
3. **Performance Bottleneck**: `getEvidenceFunnelAnalytics()` in `src/services/analytics.ts` executes 20 parallel Prisma queries and iterates over `4,572` `AIClassification` + `8,674` `SourceOccurrence` rows on every `/api/analytics` request without server-side caching.
4. **Stable Production Alias**: `https://urban-company-discovery-engine-beta.vercel.app` still points to an older deployment (`hnj1lhzth`) and must be updated after final QA.
