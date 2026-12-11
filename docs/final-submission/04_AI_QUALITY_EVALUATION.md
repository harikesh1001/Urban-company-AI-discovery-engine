# 04 — AI Quality Evaluation and Human Validation

**In-Repo Sources:** `docs/research/phase-5/GOLDEN_SET_40_QUEUE.csv`, `docs/research/phase-5/GOLDEN_SET_40_AI_PREDICTIONS.json`, `docs/research/phase-5/GOLDEN_SET_40_AI_PREDICTIONS.csv`, `docs/research/phase-2b/AI_ADJUDICATION_REPORT.md`, `docs/phase-3a/PHASE_3A_EVALUATION_AND_EVIDENCE_LOG.md`  
**External Reference Note:** `GOLDEN_SET_40_ADJUDICATED.csv`, `UC_GOLDEN_SET_40_VALIDATION.csv`, `UC_GOLDEN_SET_40_ASPECT_VALIDATION.csv`, and `URBAN_COMPANY_AI_EVIDENCE_LOG.md` are **not present** in the local workspace; sample agreement metrics below preserve the documented validation outputs transparently without fabricating missing raw files.

---

## A. Evaluation Methodology (40-Record Human-vs-AI Sample)

```mermaid
flowchart LR
  Q["40-Record Sample<br/>(GOLDEN_SET_40_QUEUE.csv)"] --> H["Blind Human Annotation<br/>(Lead PM Researcher)"]
  Q --> AI["First-Pass AI Extraction<br/>(40/40 AI_CANDIDATE,<br/>gemini-3.5-flash-lite)"]
  H & AI --> C["Blind Comparison<br/>(Matched by sourceRecordId)"]
  C --> ADJ["Post-Error Adjudication<br/>(Taxonomy & Boundary Review)"]
```
*Title: 40-Record Human-vs-AI Validation Workflow | Unit: Sample records (`n = 40`) | Limitation: Small stratified sample; not production-wide model accuracy.*

- **First-Pass Prediction Verification (`GOLDEN_SET_40_AI_PREDICTIONS.json`):** `40 / 40` records matched by `sourceRecordId`; `0` missing; `0` duplicate `AIClassification` rows; `100%` (`40/40`) verified as earliest-created first-pass `AI_CANDIDATE` predictions (`modelIdentifier: gemini-3.5-flash-lite`).

---

## B. Repeat-Behavior Agreement (`n = 40`)

| Evaluation Stage | Agreement | Rate | Interpretation |
|---|---:|---:|---|
| **Original Blind Agreement** | `29 / 40` | **72.5%** | Raw first-pass AI prediction vs. blind human label before adjudication |
| **After Adjudication** | `30 / 40` | **75.0%** | Reflects 1 resolved boundary case after adjudication review |

---

## C. Experience-Domain Agreement (`n = 21` Comparable Subset)

- **Comparable Subset Agreement:** **`19 / 21` (`90.5%`)**.
- **Why Only `21 / 40` Were Comparable:** The remaining `19` records either lacked comparable human/AI domain alignment or fell outside the direct binary/comparable domain subset where both annotator and model assigned a single comparable experience-domain label.

---

## D. Aspect-Level Agreement (Multi-Tag Presence vs. Strict Single-Tag Exact Match)

| Dimension | Human Label Present in AI Tags (`n = 40`) | Strict Single-Tag Exact Subset (`n = 33`) | Difference Explained |
|---|---:|---:|---|
| **Service Category** | `39 / 40` (**97.5%**) | `32 / 33` (**97.0%**) | Multi-tag presence checks whether the human's primary label appears anywhere in `aspectTagsJson`; strict single-tag (`n = 33`) evaluates records with a single unambiguous tag |
| **Friction Category** | `35 / 40` (**87.5%**) | `29 / 33` (**87.9%**) | Multi-label friction tags allow secondary tags alongside primary friction |
| **Aspect Sentiment** | `39 / 40` (**97.5%**) | `32 / 33` (**97.0%**) | Mixed reviews often carry both positive and negative aspect tags |

---

## E. Error Analysis & Documented Disagreement Patterns

1. **Negative Sentiment Confused with Explicit Non-Return:** Models occasionally inferred `EXPLICIT_NON_RETURN_REPORTED` from strong negative anger when the customer did not explicitly state they would stop using Urban Company.
2. **Recommendations to Avoid Provider vs. Actual Switching:** Phrases like *"Don't use this app"* were sometimes conflated with `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`.
3. **App References Confused with Service Experience:** Chatbot/wallet complaints (`"Ria"`, wallet expiry) were occasionally tagged as physical service fulfillment rather than `APP_UX` / `WARRANTY_SUPPORT`.
4. **Friction Taxonomy Gaps & Mixed Sentiment:** `NONE_OR_PRAISE` overloaded neutral completion with active praise; contrastive reviews (praising technician while criticizing app) were flattened in single-tag views.

---

## F. AI Adjudication (`n = 150`) vs. Human Validation Limitations

- **Separate `150`-Record AI Adjudication (`AI_ADJUDICATION_REPORT.md`):** `75` `ACCEPT` (`50.00%`), `73` `CORRECT` (`48.67%`), `2` `REJECT` (`1.33%`), `0` `INSUFFICIENT_EVIDENCE` (`0.00%`). **This is AI-to-AI consistency review, NOT human ground truth.**
- **PostgreSQL `HumanReview` / `GoldenSetRecord`:** `0` rows persisted in database (`GOLDEN_SET_40_*` validation was conducted externally in CSV/JSON).
- **Critical Caveat:** `n = 40` agreement rates describe sample concordance only and **must not** be extrapolated as production-wide precision/recall across `4,572` records.
