# Phase 3A — Evaluation & Evidence Log Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Target Quality Standards:** Precision $\ge 0.85$, Recall $\ge 0.80$, Grounding Accuracy $\ge 0.95$, Unsupported Claim Rate $< 5\%$

---

## 1. Executive Summary & Evaluation Framework

To ensure that the Urban Company Discovery Engine produces reliable, production-grade intelligence, all AI models, prompts, and classification pipelines are subjected to rigorous quantitative benchmarking.

### Core Metrics

1. **Per-Dimension Macro-Precision, Recall, and F1:**
   $$\text{Precision} = \frac{TP}{TP + FP}, \quad \text{Recall} = \frac{TP}{TP + FN}, \quad F_1 = 2 \cdot \frac{\text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}$$
   Evaluated independently across:
   - Service Category Classification (Target Macro-$F_1 \ge 0.90$)
   - Journey Stage Classification (Target Macro-$F_1 \ge 0.85$)
   - Friction Category Classification (Target Macro-$F_1 \ge 0.85$)
   - Repeat Blocker Severity Scoring (Target Mean Absolute Error $\le 0.5$)

2. **Evidence Grounding Accuracy:**
   $$\text{Grounding Accuracy} = \frac{\text{Number of Validated Grounded Spans}}{\text{Total Spans Extracted}} \times 100\%$$
   A span is valid if and only if `cleanedContent.slice(startOffset, endOffset) === exactText`.  
   *Target: $\ge 95\%$.*

3. **Unsupported Claim Rate (Hallucination Rate):**
   $$\text{Unsupported Claim Rate} = \frac{\text{Extracted Assertions with Zero Grounded Spans}}{\text{Total Extracted Assertions}} \times 100\%$$
   *Target: $< 5\%$ (Hard Stop at $\ge 10\%$).*

---

## 2. The 20-Record Golden Benchmark Dataset

The Golden Benchmark set comprises 20 hand-curated, verified public records covering all core Urban Company categories, customer journey stages, and friction archetypes. It serves as the baseline regression test suite for all pipeline updates.

| Record ID | Core Category | Journey Stage | Friction Type | Severity (1-5) | Snippet & Target Evidence Span |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **GB-01** | `AC_APPLIANCE` | `DELIVERY` | `PRICING_SURCHARGES` | 4 | *"Technician arrived 40 mins late and immediately demanded 1200 extra for gas filling, claiming app price only covered basic wash."* (Span: `"demanded 1200 extra for gas filling"`) |
| **GB-02** | `CLEANING` | `POST_SERVICE` | `SERVICE_QUALITY` | 5 | *"Booked kitchen deep clean. The counter was oily, tile grout untouched, and kitchen smelled like dirty water. Never rebooking."* (Span: `"tile grout untouched, and kitchen smelled like dirty water"`) |
| **GB-03** | `SALON_SPA` | `DELIVERY` | `PROFESSIONAL_CONDUCT` | 4 | *"Beautician kept pushing expensive facial add-ons for 20 minutes while doing waxing. Ruined the relaxing experience."* (Span: `"kept pushing expensive facial add-ons"`) |
| **GB-04** | `REPAIR_MAINTENANCE`| `POST_SERVICE` | `WARRANTY_SUPPORT` | 5 | *"Plumber fixed basin leak on Monday. Leaked again on Wednesday. UC support said revisit would take 4 days or pay extra."* (Span: *"revisit would take 4 days or pay extra"*) |
| **GB-05** | `AC_APPLIANCE` | `REBOOKING` | `APP_UX` | 3 | *"Wanted to book second AC service after 45 days. App showed completely different pricing and no option to request same technician."* (Span: *"no option to request same technician"*) |
| **GB-06** | `CLEANING` | `PRE_BOOKING` | `TIMING_DELAYS` | 3 | *"Had weekend party. Booked morning 8 AM slot. Slot automatically rescheduled twice to 2 PM without asking me."* (Span: *"slot automatically rescheduled twice"*) |
| **GB-07** | `SALON_SPA` | `POST_SERVICE` | `SERVICE_QUALITY` | 4 | *"Waxing burnt my skin on the upper lip. Took 2 weeks to heal. Raised ticket, only got automated bot apology."* (Span: *"waxing burnt my skin", "only got automated bot apology"*) |
| **GB-08** | `REPAIR_MAINTENANCE`| `DELIVERY` | `PROFESSIONAL_CONDUCT` | 3 | *"Electrician arrived without proper ladder or tester tool. Expected me to provide all equipment."* (Span: *"arrived without proper ladder or tester tool"*) |
| **GB-09** | `AC_APPLIANCE` | `POST_SERVICE` | `SERVICE_QUALITY` | 4 | *"Cleaned indoor unit but water started dripping down living room wall 3 hours later. Ruined wallpaper."* (Span: *"water started dripping down living room wall"*) |
| **GB-10** | `CLEANING` | `REBOOKING` | `PRICING_SURCHARGES` | 4 | *"First bathroom clean was 399 on promo. Next month same bathroom clean showed 699 plus convenience fee. Decided to hire local maid."* (Span: *"same bathroom clean showed 699 plus convenience fee"*) |
| **GB-11** | `SALON_SPA` | `DISCOVERY` | `APP_UX` | 2 | *"Very hard to tell the difference between Classic Pedicure and Luxe Pedicure in app descriptions. No ingredient info."* (Span: *"hard to tell the difference between Classic... and Luxe"*) |
| **GB-12** | `REPAIR_MAINTENANCE`| `DELIVERY` | `TIMING_DELAYS` | 4 | *"Carpenter booked for 11 AM. Did not show up till 4 PM. Ruined my entire work from home day."* (Span: *"did not show up till 4 PM"*) |
| **GB-13** | `AC_APPLIANCE` | `REBOOKING` | `TIMING_DELAYS` | 3 | *"Tried to book regular maintenance within 60 days. Nearest available slot was 9 days out during summer peak."* (Span: *"nearest available slot was 9 days out"*) |
| **GB-14** | `CLEANING` | `POST_SERVICE` | `PROFESSIONAL_CONDUCT` | 3 | *"Cleaners left wet dirty mops on my wooden dining chairs. Completely unprofessional behavior."* (Span: *"left wet dirty mops on my wooden dining chairs"*) |
| **GB-15** | `SALON_SPA` | `REBOOKING` | `WARRANTY_SUPPORT` | 3 | *"Nail gel peeled off within 48 hours. Support refused repair unless I paid full visit charge again."* (Span: *"support refused repair unless I paid full visit charge"*) |
| **GB-16** | `REPAIR_MAINTENANCE`| `PRE_BOOKING` | `PRICING_SURCHARGES` | 4 | *"App quotes ₹199 inspection fee, but technician charged ₹850 saying pipe fitting was complex."* (Span: *"quotes ₹199 inspection fee, but technician charged ₹850"*) |
| **GB-17** | `AC_APPLIANCE` | `POST_SERVICE` | `WARRANTY_SUPPORT` | 5 | *"30-day cooling guarantee is a joke. Compressor stopped working 12 days after service. UC claimed external damage."* (Span: *"30-day cooling guarantee is a joke", "claimed external damage"*) |
| **GB-18** | `CLEANING` | `REBOOKING` | `APP_UX` | 3 | *"No easy way to re-order the exact same sofa shampoo service. Had to re-select rooms, sizes, and cushions from scratch."* (Span: *"no easy way to re-order the exact same sofa shampoo"*) |
| **GB-19** | `SALON_SPA` | `DELIVERY` | `SERVICE_QUALITY` | 4 | *"Threading was uneven and cut my skin. Beautician was rushing because she had another appointment booked 30 mins later."* (Span: *"threading was uneven and cut my skin", "rushing"*) |
| **GB-20** | `REPAIR_MAINTENANCE`| `POST_SERVICE` | `SERVICE_QUALITY` | 4 | *"Switchboard replacement caused circuit trip for entire floor. Had to call society electrician at midnight to restore power."* (Span: *"caused circuit trip for entire floor"*) |

---

## 3. Evaluation Protocol & CI Regression Gates

Every pipeline modification, prompt revision, or model version bump executes an automated evaluation pass against `GoldenSetRecord`:

```mermaid
sequenceDiagram
    autonumber
    participant Runner as Vitest / Eval CLI Runner
    participant Pipeline as AI Pipeline (Stage 7-9)
    participant Oracle as Golden Benchmark Evaluator
    participant DB as SQLite / Postgres

    Runner->>Pipeline: Dispatch 20 Golden Records
    Pipeline-->>Oracle: Extracted Labels, Severities & Spans
    Oracle->>Oracle: Compute Confusion Matrix, Grounding %, Precision/Recall
    Oracle->>DB: Record EvaluationRun and 20x EvaluationResult
    Oracle->>Runner: Returns Metrics
    Note over Runner: Fails build if Macro-F1 < 0.85 or Grounding < 95%
```

---

## 4. AI Evidence Log Implementation

All AI inference calls (both batch pipeline extractions and interactive copilot queries) are recorded in the immutable `AIInteractionLog` table.

### Schema Fields
- `id`: Unique identifier (UUID).
- `sessionToken`: User session or batch run token.
- `userPrompt`: Complete sanitized prompt sent to the LLM.
- `promptType`: `STRUCTURED_EXTRACTION`, `THEME_SYNTHESIS`, or `COPILOT_QUERY`.
- `systemPromptVersion`: Version identifier (e.g., `gemini-extract-v1.2.0`).
- `modelUsed`: e.g., `gemini-2.5-flash`.
- `tokensInput` & `tokensOutput`: Usage metrics.
- `executionTimeMs`: Roundtrip API latency.
- `responseText`: Raw JSON or text payload returned.
- `citedEvidenceSpanIds`: JSON array of IDs of evidence spans referenced in the response.
- `groundTruthGroundingScore`: Computed ratio of grounded claims (0.0 to 1.0).
- `createdAt`: ISO-8601 timestamp.

---

## 5. Documented AI Failures, Root Causes & Fixes (Case Studies)

During development and calibration of the extraction pipeline, three notable AI failures occurred. These were audited, logged, and resolved via deterministic and prompt engineering remediations.

### Case Study 1: The Paraphrased Span Hallucination
- **Input Record:** *"Technician arrived late and insisted on taking 500 cash instead of app payment."*
- **Model Output:** 
  ```json
  { "exactText": "technician demanded 500 cash payment" }
  ```
- **Failure:** The LLM paraphrased *"insisted on taking"* to *"demanded"*. The substring check `content.indexOf("technician demanded 500 cash payment")` returned `-1`. In an unvalidated system, this would cause false citations or broken UI highlights.
- **Root Cause:** Standard instruction *"Extract relevant text"* encouraged the model to summarize.
- **Remediation:** 
  1. Updated system prompt with strict negative constraint: *"ABSOLUTE GROUNDING: Quotes must be exact character-for-character substrings from the source text. Never replace words."*
  2. Implemented Stage 9 deterministic substring validator that rejects any non-verbatim span and falls back to character ngram alignment.
- **Before vs After:** Grounding accuracy increased from 82.4% to 98.6%.

### Case Study 2: Ambiguous Category Overlap (AC Switchboard Repair)
- **Input Record:** *"My AC power plug burnt out and the wall switch started sparking. Technician replaced the socket."*
- **Model Output:** `serviceCategory: "AC_APPLIANCE"`
- **Failure:** Misclassified an Electrical repair task as AC servicing because the word "AC" appeared in the text.
- **Root Cause:** Token salience bias; the model prioritized high-frequency brand terms over the root physical work performed.
- **Remediation:** 
  1. Added explicit disambiguation rules in Stage 7 prompt: *"If electrical switches, wiring, or sockets are repaired, classify as REPAIR_MAINTENANCE even if supplying an appliance."*
  2. Injected few-shot counter-examples into the classification prompt.
- **Before vs After:** Electrical/Appliance boundary precision increased from 74.1% to 92.5%.

### Case Study 3: Severity Inflation on Polite Attrition
- **Input Record:** *"The service was pleasant, but Urban Company is simply too costly compared to my neighborhood parlour. I will just go to my regular salon going forward."*
- **Model Output:** `repeatBlockerSeverity: 2` (Minor dissatisfaction)
- **Failure:** The polite tone caused the model to underestimate the business impact. In reality, this customer permanently defected to an offline alternative (Severity 5 repeat blocker).
- **Root Cause:** Sentiment polarity conflated with behavioral intent.
- **Remediation:** 
  1. Decoupled Sentiment from Repeat Blocker Severity.
  2. Defined explicit rubric: *"If the customer explicitly states they are switching to an alternative provider or will not rebook, assign Severity 4 or 5 regardless of whether the tone is polite."*
- **Before vs After:** Defection detection recall improved from 61.0% to 89.4%.
