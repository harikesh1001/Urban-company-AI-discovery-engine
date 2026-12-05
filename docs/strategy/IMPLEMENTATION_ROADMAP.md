# Phase 0 — Phased Implementation Roadmap (Phase 1 to Phase 7)

**Date:** 2026-12-05  
**Rule:** Do not start Phase 1 automatically; await explicit approval after Phase 0 review.

---

## Phase 1 — Collection Engine Upgrade (Priority Backlog)
1. **P1.1 — Persist Storefront Metadata (`country`, `lang`, `rating`):** Update `appStoreCollector.ts` and `googlePlayCollector.ts` to store `country`, `lang`, and `rating` in `SourceOccurrence.platformMetadataJson` so Geography & Rating analytics become `VERIFIED`.
2. **P1.2 — Complete YouTube Collector (`youtubeCollector.ts`):** Implement official YouTube Data API v3 `commentThreads.list` adapter (gracefully skipping if `YOUTUBE_API_KEY` is absent).
3. **P1.3 — Add Rate-Limited Reddit Collector:** Collect public Reddit threads (`r/india`, `r/bangalore`, `r/delhi`, `r/mumbai`) with User-Agent compliance and deduplication.
4. **P1.4 — Multi-Market Storefront Collection:** Run App Store & Play Store collectors for `in` (`en`, `hi`), `ae`, and `sg` storefronts.

## Phase 2 — Urban Company Taxonomy & Classification Scale-Up
1. **P2.1 — Pilot Coding & Human Review:** Adjudicate 40–50 `PENDING_REVIEW` records in `Human Review` to establish `HumanReview` baseline.
2. **P2.2 — Golden Set Curation:** Annotate 40+ diverse `GoldenSetRecord`s (covering `STRAIGHTFORWARD`, `AMBIGUOUS`, `HARD_COUNTER_EXAMPLE`).
3. **P2.3 — Expand Classification Coverage:** Batch-classify eligible unclassified records (`4,419` remaining) using `gemini-3.5-flash-lite` with `EvidenceSpan` offset verification and rate/budget caps.

## Phase 3 — Evidence Intelligence & Synthesis
1. **P3.1 — Persist Validated Themes:** Promote empirical clusters from `/api/themes/suggest` into `ResearchTheme` + `ThemeVersion` + `ThemeEvidence` (with supporting AND contradictory spans).
2. **P3.2 — Author Research Questions & Insights:** Link `ResearchQuestion` -> `ResearchInsight` -> `InsightEvidence`.

## Phase 4 — Opportunity & Product Strategy
1. **P4.1 — Persist Scored `ProductOpportunity` Rows:** Score competing concepts (`Service Assurance & Recovery`, `Smart Service Brief`, `Service Memory & Repeat` / `Home Care Companion`) using transparent MCDR dimensions and counter-evidence.

## Phase 5 — Distinctive Urban Company Consumer MVP
1. **P5.1 — Refine `/companion` Around Winning Concept:** Deepen `My Home`, `Care & Recovery`, `Smart Service Brief`, and `Planner` based on Phase 4 opportunity selection (never committing to features without a supporting research hypothesis).

## Phase 6 — Evaluation & Research Copilot
1. **P6.1 — Execute `EvaluationRun`:** Compute verified Accuracy, Macro-F1, and Cohen's Kappa against the Golden Set.
2. **P6.2 — Copilot Multi-Stage Retrieval:** Include persisted `ResearchTheme`s, `ResearchInsight`s, and `ProductOpportunity`s in Copilot citations.

## Phase 7 — Final Storytelling, Usability & Production Release
1. **P7.1 — Conduct 3 Genuine External Usability Sessions** (`docs/mvp/USABILITY_TEST_PLAN.md`) and log results in `ResearchExperiment`.
2. **P7.2 — Link Vercel & Deploy Production** (`urban-company-discovery-engine`).
