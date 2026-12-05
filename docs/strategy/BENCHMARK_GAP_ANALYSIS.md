# Phase 0 — Benchmark Gap Analysis

**Date:** 2026-12-05  
**Scope:** Comparison of our verified Urban Company Discovery Engine implementation against benchmark discovery-engine patterns (Rohit9252/discovery-engine Lens, Myntra AI-Powered Discovery Engine, SIP Drop-off Lens, and INDmoney / Groww SIP Discovery Engines).  
*(Note: Benchmark pattern criteria are evaluated against the project's Phase 0 specification and our own verified codebase.)*

---

## 1. Benchmark Comparison Matrix

| Benchmark Pattern | What We Already Have (`VERIFIED`) | What Is Incomplete (`VERIFIED` / `INFERRED`) | What Is Missing (`VERIFIED`) |
| :--- | :--- | :--- | :--- |
| **A. Rohit Lens (Google Photos)** | Exact `EvidenceSpan` character-offset validation (`383` spans), source-level traceability (`SourceOccurrence`), fixed taxonomy enums (`schemas.ts`), read-only grounded `ResearchCopilot`. | `ResearchOverview` & `EvidenceExplorer` compute live from Supabase on each request rather than precomputed summary snapshots. | Real external user-research validation (`0` external usability sessions completed; `0` human interviews). |
| **B. Myntra Discovery Engine** | `Source` registry (4 sources), `AIClassification` schema, MCDR `scoring.ts` opportunity formula. | Only `153 / 4,572` (**3.35%**) eligible records are AI-classified; `0` human reviews (`HumanReview = 0`). | Pilot coding + human-approved taxonomy lock + full-corpus classification + `ProductOpportunity` records (`0` persisted). |
| **C. SIP Drop-off Lens** | Multi-source collection (`8,674` occurrences), deduplication & InstaHelp relevance funnel (`533` excluded), `reportedRepeatBehavior` enum (`REPEAT_BOOKING_EXPLICITLY_REPORTED` vs `EXPLICIT_NON_RETURN_REPORTED` vs `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`). | Longitudinal outcome comparison is limited because `153` classified records are concentrated in recent/app-store reviews; Reddit longitudinal stories are only `4` records. | Automated Reddit/forum story collector to capture multi-month customer journeys & repeat vs. churn comparisons. |
| **D. INDmoney & Groww** | Deterministic `metrics.ts` (Accuracy, Macro-F1, Cohen's Kappa), `evaluation.ts`, monthly/quarterly/yearly time coverage (`analytics.ts`), `ResearchExperiment` table. | `GoldenSetRecord` = `0`, `EvaluationRun` = `0` — benchmark metrics are `NOT AVAILABLE` in live DB. | Persisted Golden Set annotations (40–100 records), executed `EvaluationRun`, and hypothesis-linked persisted `ResearchInsight`s (`0`). |

---

## 2. Highest-Leverage Gaps to Close Next (`INFERRED`)

1. **Human Adjudication & Golden Set (`0` rows):** Adjudicate a baseline sample (e.g., 40–100 records) in `Human Review` and `GoldenSetRecord` so Precision, Recall, Macro-F1, and Cohen's Kappa become `VERIFIED` metrics.
2. **Corpus Classification Scale-Up (`3.35%` -> target coverage):** Expand classification beyond 153 records (with cost/rate controls) and persist validated `ResearchTheme`, `ResearchInsight`, and `ProductOpportunity` rows.
3. **Source & Metadata Enrichment (`0` geo, `4` Reddit, `0` YouTube):** Complete `youtubeCollector.ts`, add a rate-limited Reddit collector, and capture `country` / `lang` in `SourceOccurrence.platformMetadataJson`.
4. **External Usability Validation (`0` sessions):** Run 3 genuine external user sessions on `/companion` using `docs/mvp/USABILITY_TEST_PLAN.md`.
