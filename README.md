# Urban Company Discovery Intelligence Platform

**Product Management Fellowship — Attempt 2 (Graduation Assignment)**

An evidence-backed AI discovery and customer retention intelligence platform diagnosing post-first-service customer behavior, cross-category consideration, and disintermediation for **Urban Company**.

## Core Objective
Discover causal drivers of why eligible customers return or churn after their anchor booking, increasing the 90-day repeat service booking rate.

## Architectural Foundation
Reuses validated, domain-agnostic engineering assets from the Groww prototype:
- Deterministic Evaluation Engine (`metrics.ts`: Accuracy, Macro-F1, Cohen's Kappa, Confusion Matrices)
- SHA-256 Deduplication & Normalization (`deduplication.ts`)
- Decoupled Source & Concordance Verification (`sourceVerification.ts`)
- MCDR Opportunity Prioritization Formula (`scoring.ts`)
- Deterministic Quality Verification Suite (`quality_checks.ts`)

## Project Isolation Note
This repository is completely isolated from the separate Jayshu Shasti devotional application (`jayshu-seven-days-of-shasti`). It maintains its own package configuration, database, and deployment lifecycle.

## Phase 9: Home Care & Recovery Companion MVP (`/companion`)
Built for the provisionally selected `OPP-1` opportunity (`Customer-Controlled Post-Service Home Care & Recovery Companion`):
- **Consumer MVP UI**: `/companion` (`src/app/companion/page.tsx`) with Onboarding, Home Dashboard, Service Memory (`CUSTOMER_ENTERED`), Care & Recovery Checklists (`SOURCED_GUIDANCE` + provider-terms warranty disclaimer), AI Companion (`gemini-3.5-flash-lite` + deterministic fallback + safety-critical non-diagnosis escalation), and Customer-Controlled Next-Need Planner.
- **Session Isolation**: Strict household scoping via HTTP-only `uc_companion_session` cookie (`SHA-256` token hash) and `isDemo` separation for synthetic demo households.
- **MVP Documentation**: See `docs/mvp/` (`PRODUCT_OVERVIEW.md`, `USER_FLOWS.md`, `AI_GUARDRAILS.md`, `ANALYTICS_AND_METRICS.md`, `TEST_RESULTS.md`, `DEPLOYMENT_GUIDE.md`, `SECURITY_AUDIT.md`, `AI_QUALITY_AUDIT.md`, `USABILITY_TEST_PLAN.md`, `RELEASE_READINESS.md`, `PREVIEW_DEPLOYMENT.md`, `END_TO_END_TEST_RESULTS.md`, `DEMO_WALKTHROUGH.md`).
