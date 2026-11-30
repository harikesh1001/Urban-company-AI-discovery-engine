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
