# 01 — Executive Project Overview

**Project:** Urban Company Discovery Engine & Home Care & Recovery Companion  
**Assignment Context:** Product Management Fellowship — Attempt 2 (Graduation Submission)  
**Current MVP Status:** **READY TO FREEZE MVP WITH DOCUMENTED LIMITATIONS** (`2026-12-10`)

---

## 1. Project Background & Business Context

Urban Company is a leading home-services marketplace across categories such as AC & appliance repair, home cleaning, plumbing/electrical repairs, and salon/spa. While first-time service execution often succeeds (`1,775` positive empirical records in our analyzed corpus), sustaining **90-day repeat booking behavior** across core categories requires post-service trust, clear recall of past work, and reliable recovery when an issue arises.

## 2. Problem Space & Project Objective

- **Business Objective:** Understand causal drivers of post-anchor repeat booking vs. non-return in core Urban Company categories and design a customer-side product solution that improves **90-Day Repeat Booking Rate** without relying on discounts, coupons, memberships, pricing changes, partner ops changes, or automated bookings.
- **Core Problem Observed:** Customers who book multiple home services lack a single household memory of what was serviced, when warranties expire, what maintenance checks matter next, and how to track post-service issues without getting stuck in generic support-bot loops.

## 3. Research Approach & Discovery Engine Overview

Because primary customer interviews were skipped, the team built the **Urban Company Discovery Engine** (`/`, 10-module research workspace) to ingest, deduplicate, screen, and classify public customer feedback from Google Play, Apple App Store, and exploratory Reddit threads:

- **Empirical Corpus:** `8,674` persisted `SourceOccurrence`s → `5,105` unique canonical `SourceRecord`s → `4,572` eligible empirical records (`533` excluded, including `251` InstaHelp) → `4,572` automated classifications (`100%` coverage: `640` Gemini, `89` deterministic fallback, `3,843` offline heuristic `v2.2.0`) and `8,489` verbatim `EvidenceSpan`s.
- **Discovery Engine & Companion Relationship:** The **Discovery Engine** (`/`) is the empirical research and prioritization workbench; the **Home Care & Recovery Companion** (`/companion`) is the consumer-facing product solution directly derived from the top-ranked opportunity.

## 4. Selected Opportunity & Home Care Companion Overview

- **Selected Opportunity (`52 / 55`, Rank #1 across all 4 sensitivity views):** **Customer-Controlled Post-Service Home Care & Recovery Companion** (`docs/product/OPPORTUNITY_DECISION_REPORT.md`).
- **Target Customer Segment (Corpus-Derived Hypothesis):** Repeat home-service users and multi-service households managing appliances and recurring maintenance (`324` AC/appliance, `771` home cleaning, `247` repair, `180` multi-category records; no demographic claims inferred).
- **Value Proposition:** Gives households a calm, customer-controlled workspace for **Service Memory** (dates, notes, warranty expiry), **Care & Maintenance** (post-service verification checklists and user-set reminders), **Issue Resolution** (5-stage local recovery tracker), and a **Grounded AI Companion** that cites saved records and abstains honestly when details are missing.
- **MVP Scope Boundaries:** Explicitly **not** connected to live Urban Company booking, payment, partner dispatch, or customer-support CRM systems.

## 5. Major Outcomes, Validation Status & Limitations

- **Technical Verification:** `tsc --noEmit` (`0` errors), `vitest run` (`133/133` tests across `23` files), `next lint` (`0` warnings/errors), `next build` (`29/29` routes), `0` console errors, `0` HTTP 4xx/5xx responses, and `0` horizontal overflow across `6` viewports (`375×812` to `1440×900`).
- **Validation Status:** `12/12` post-fix **AI-simulated** persona-task completions (`SIMULATED_USABILITY_EVALUATION.md`), plus `40`-record human-vs-AI golden-set sample agreement (`72.5%` blind / `75%` adjudicated repeat behavior; `90.5%` comparable experience domain).
- **Key Limitations:**
  1. Zero real-user interviews and zero external customer usability tests completed.
  2. Public-feedback selection bias (vocal complaints/praise; missing silent non-returners; no direct linkage to Urban Company retention cohorts).
  3. Public beta (`https://urban-company-discovery-engine-beta.vercel.app`) reflects commit `d04fa3b` and awaits authorization to promote the latest local QA fixes (`ISS-01`–`ISS-08`).
- **Future Opportunities:** Real customer interviews, external usability testing (`n >= 3`), expanded golden-set human review, instrumentation & controlled pilot, and authorized Urban Company backend integration.
