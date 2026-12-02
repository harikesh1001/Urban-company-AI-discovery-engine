# Phase 3A — AI Pipeline Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Primary Engine:** Google Gemini 2.5 Flash (Free Tier) + Deterministic TypeScript Verification Engine

---

## 1. Pipeline Overview & Design Principles

The Urban Company Consumer Growth AI Discovery Engine uses a 15-stage pipeline designed to transform messy, multi-source customer feedback into grounded, auditable product opportunities aimed at increasing 90-day service repeat rates.

### Core Architectural Principles
1. **Zero Hallucination Tolerance:** Generative AI is used strictly for extraction, classification, and synthesis under rigorous JSON schema constraints. All claims must link back to exact character-offset evidence spans.
2. **Cost-Zero Free-Tier Feasibility:** Optimized for Google Gemini 2.5 Flash under strict free-tier quotas (15 requests per minute, 1,000,000 tokens per minute, 1,500 requests per day) without introducing paid fallback dependencies.
3. **Deterministic Fallbacks:** When the AI API is rate-limited or unavailable, the system degrades gracefully to rule-based regex classifiers and local heuristics.
4. **Human-in-the-Loop Validation:** Exploratory machine findings are isolated from validated research findings until approved by a human product researcher.

---

## 2. The 15-Stage AI Pipeline Architecture

```mermaid
flowchart TD
    subgraph DataIngestionAndSanitization["Data Ingestion & Sanitization"]
        S1["Stage 1: COLLECT"] --> S2["Stage 2: NORMALIZE"]
        S2 --> S3["Stage 3: DEDUPLICATE"]
        S3 --> S4["Stage 4: PRIVACY FILTER (PII Redaction)"]
        S4 --> S5["Stage 5: RELEVANCE FILTER (Urban Company Scope)"]
        S5 --> S6["Stage 6: LANGUAGE PROCESS (Hinglish/Hindi Normalization)"]
    end

    subgraph StructuredInformationExtraction["Structured Extraction & Grounding"]
        S6 --> S7["Stage 7: STRUCTURED EXTRACTION (Aspects, Journey, Friction)"]
        S7 --> S8["Stage 8: CLASSIFICATION VALIDATION (Schema & Confidence)"]
        S8 --> S9["Stage 9: EVIDENCE-SPAN VALIDATION (Exact Offset Slicing)"]
    end

    subgraph DiscoveryAndSynthesis["Discovery & Research Synthesis"]
        S9 --> S10["Stage 10: EXPLORATORY AGGREGATION (Cluster & Candidate Themes)"]
        S10 --> S11["Stage 11: HUMAN REVIEW (Researcher Gate)"]
        S11 --> S12["Stage 12: THEME VALIDATION (Versioned Themes)"]
        S12 --> S13["Stage 13: INSIGHT SYNTHESIS (90-Day Repeat Root Causes)"]
        S13 --> S14["Stage 14: OPPORTUNITY GENERATION (Zero-Cost Interventions)"]
        S14 --> S15["Stage 15: RESEARCH REPORT (Auditable Artifacts & Executive Brief)"]
    end
```

---

## 3. Comprehensive Stage-by-Stage Specification

### Stage 1: COLLECT
- **Objective:** Ingest raw feedback payloads from public APIs, batch files, or verified user research notes.
- **Input:** Raw JSON/CSV payload containing `rawContent`, `sourceKey`, `externalRecordId`, `publishedAt`, and optional `canonicalUrl`.
- **Processing Logic:** Validate schema presence, parse dates into standard ISO-8601 strings, record `SourceCollectionRun`.
- **Validation Criteria:** Must contain non-empty `rawContent` and identifiable `sourceKey`.
- **Failure Mode & Handling:** Schema validation failure returns `ERR_SCHEMA_MALFORMED`. Record is logged in error table and rejected.

### Stage 2: NORMALIZE
- **Objective:** Standardize Unicode text, clean control characters, and normalize whitespace.
- **Input:** `rawContent` string.
- **Processing Logic:** NFKC Unicode normalization, replace Windows CRLF with standard `\n`, strip raw HTML tags while preserving punctuation.
- **Validation Criteria:** Output string length between 20 and 10,000 characters.
- **Failure Mode & Handling:** Strings shorter than 20 characters rejected as `ERR_CONTENT_TOO_SHORT`. Strings over 10,000 characters truncated with warning logged.

### Stage 3: DEDUPLICATE
- **Objective:** Eliminate exact duplicates and syndicated cross-posts.
- **Input:** Normalized content.
- **Processing Logic:** Compute SHA-256 hash over normalized, lowercase string (`contentHash`). Perform DB indexed lookup.
- **Validation Criteria:** Hash must not already exist in `SourceRecord` table.
- **Failure Mode & Handling:** On collision, record is marked as `DUPLICATE_CONTENT` and linked to existing record; collection run counter updated.

### Stage 4: PRIVACY FILTER (PII Redaction)
- **Objective:** Redact all Personally Identifiable Information (PII) before storage and LLM processing.
- **Input:** Normalized text.
- **Processing Logic:** Apply multi-pattern regex redaction:
  - Phone numbers: Indian 10-digit mobile patterns (`+91`, `0`, space/hyphen delimited) $\rightarrow$ `[PHONE_REDACTED]`
  - Email addresses: RFC 5322 regex $\rightarrow$ `[EMAIL_REDACTED]`
  - Physical addresses: Apartment/Flat/Tower/Villa identifiers $\rightarrow$ `[ADDRESS_REDACTED]`
  - Real names: Named Entity Recognition / heuristic capitalized name sequences $\rightarrow$ `[NAME_REDACTED]`
- **Validation Criteria:** Zero unredacted 10-digit phone numbers or email patterns.
- **Failure Mode & Handling:** High-risk unredactable records are quarantined (`EXCL_PII_BREACH`) and prevented from downstream processing.

### Stage 5: RELEVANCE FILTER (Urban Company Scope)
- **Objective:** Filter out off-topic content, competitor-only complaints, and partner-app complaints.
- **Input:** Redacted text string.
- **Processing Logic:** Fast keyword filter followed by Gemini 2.5 Flash zero-shot relevance check:
  - Discard partner supply complaints (commissions, partner app onboarding, partner penalties).
  - Confirm relevance to Urban Company customer experience in core categories (Cleaning, Appliances, Salon/Spa, Plumber/Electrician/Carpenter, Men's Grooming).
- **Model / Prompt:** `gemini-2.5-flash` with temperature `0.0`, structured boolean output `isRelevantCustomerFeedback`.
- **Validation Criteria:** `isRelevantCustomerFeedback === true` and category in core list.
- **Failure Mode & Handling:** Irrelevant records archived with reason `EXCL_PARTNER_SUPPLY` or `EXCL_OFF_TOPIC`.

### Stage 6: LANGUAGE PROCESS (Hinglish/Hindi Normalization)
- **Objective:** Detect language and transliterate/translate Hindi and Hinglish idioms to ensure accurate semantic extraction.
- **Input:** Multilingual feedback text.
- **Processing Logic:** Detect language (English, Hindi Devanagari, or Hinglish Romanized). Maintain dual fields: `cleanedContent` (original redacted text for verbatim quotes) and `normalizedLanguageText` (English contextual translation for semantic clustering).
- **Model / Prompt:** Few-shot transliteration dictionary for common Hinglish service terms (e.g., *kachra*, *loot macha rakhi hai*, *barbaad*, *paise doob gaye*, *service acchi thi par delay hua*).
- **Validation Criteria:** Retain original character offsets for span extraction against `cleanedContent`.

### Stage 7: STRUCTURED EXTRACTION (Aspects, Journey, Friction)
- **Objective:** Extract multi-dimensional classifications and verbatim evidence spans in a single structured LLM invocation.
- **Input:** `cleanedContent` string.
- **Model / Prompt:** `gemini-2.5-flash` with temperature `0.1` and strict JSON Schema output.
- **Extracted Dimensions:**
  1. `serviceCategory`: Inferred core category.
  2. `journeyStage`: Discovery, Pre-Booking, Delivery, Post-Service, Rebooking.
  3. `frictionCategory`: Service Quality, Pricing & Surcharges, Timing & Delays, Professional Conduct, App UX, Guarantee & Warranty, Customer Support.
  4. `repeatBlockerSeverity`: Score 1 (Minor inconvenience) to 5 (Definite attrition / customer churn).
  5. `evidenceSpans`: Array of `{ exactText, spanType, sentiment }`.
- **Validation Criteria:** Output matches strict JSON schema with all required fields.

### Stage 8: CLASSIFICATION VALIDATION
- **Objective:** Enforce taxonomy constraints and confidence thresholds.
- **Input:** Raw JSON extraction from Stage 7.
- **Processing Logic:** Validate that extracted values exist in `ClassificationLabel` dictionary. Check confidence scores. If confidence $< 0.65$, tag classification as `REQUIRES_HUMAN_REVIEW`.
- **Failure Mode & Handling:** Invalid enum values mapped to fallback `OTHER_UNCATEGORIZED` and flagged for manual audit.

### Stage 9: EVIDENCE-SPAN VALIDATION
- **Objective:** Verify that extracted evidence spans exist verbatim in the cleaned content.
- **Input:** `cleanedContent` and array of `{ exactText, spanType }`.
- **Processing Logic:** Deterministic substring search:
  ```typescript
  const startOffset = cleanedContent.indexOf(exactText);
  if (startOffset === -1) {
    throw new GroundingError('Span text not found in source content');
  }
  const endOffset = startOffset + exactText.length;
  ```
- **Validation Criteria:** `cleanedContent.slice(startOffset, endOffset) === exactText`.
- **Failure Mode & Handling:** Any hallucinated or paraphrased span is discarded (`ERR_GROUNDING_OFFSET_MISMATCH`). The record cannot be cited for that aspect without verbatim grounding.

### Stage 10: EXPLORATORY AGGREGATION
- **Objective:** Cluster grounded records into preliminary, unverified research themes.
- **Input:** Validated records and evidence spans.
- **Processing Logic:** Group by `serviceCategory`, `frictionCategory`, and `journeyStage`. Compute term-frequency and semantic similarity clusters. Assign to `researchLane = 'EXPLORATORY'`.
- **Validation Criteria:** Cluster must contain at least 3 distinct `SourceRecord` citations to be promoted to candidate theme.

### Stage 11: HUMAN REVIEW (Researcher Gate)
- **Objective:** Human researcher audit of candidate themes and controversial records.
- **Input:** Exploratory themes and Tier 2 candidate records.
- **Processing Logic:** Researcher interface in Discovery Engine UI. Reviewer can accept, edit, split, merge, or reject themes. Reviewer verifies URL provenance and span grounding.
- **Validation Criteria:** Mandatory review log recorded in `HumanReview` and `AuditEvent`.

### Stage 12: THEME VALIDATION
- **Objective:** Formalize human-approved themes into versioned, immutable research entities.
- **Input:** Approved theme with curated evidence citations.
- **Processing Logic:** Create `ResearchTheme` with `researchLane = 'VALIDATED'`, increment `ThemeVersion` number, snapshot supporting `ThemeEvidence` records.
- **Validation Criteria:** Must cite at least 3 verified Tier 1 or Tier 5 records; must specify repeat blocker severity (1-5).

### Stage 13: INSIGHT SYNTHESIS (90-Day Repeat Root Causes)
- **Objective:** Synthesize validated themes into actionable product insights explaining why customers fail to rebook within 90 days.
- **Input:** Validated themes and associated journey spans.
- **Model / Prompt:** `gemini-2.5-flash` with temperature `0.2`. Prompt instructs the model to act as a Senior PM analyzing the 90-day repeat cohort (excluding InstaHelp, refunds, and redos).
- **Output:** Formatted `ResearchInsight` with statement, rationale, impact hypothesis, and cited evidence spans.
- **Validation Criteria:** Explicitly addresses the 90-day post-anchor booking window.

### Stage 14: OPPORTUNITY GENERATION
- **Objective:** Generate zero-cost digital product opportunities addressing identified insights.
- **Input:** Validated `ResearchInsight`.
- **Model / Prompt:** `gemini-2.5-flash` with temperature `0.2` and constraint enforcement:
  - Customer-side digital interventions only.
  - Zero-cost feasibility: No discounts, no price cuts, no paid marketing, no partner commission changes.
  - Target effort estimate between 1 and 6 weeks.
- **Output:** Formatted `ProductOpportunity` with problem statement, proposed solution, target cohort, and feasibility flag.
- **Validation Criteria:** `zeroCostFeasibilityFlag === true`.

### Stage 15: RESEARCH REPORT
- **Objective:** Compile synthesized themes, insights, and opportunities into auditable research artifacts and executive summaries.
- **Input:** Validated entities and evaluation benchmarks.
- **Processing Logic:** Generate Markdown and HTML reports, linking every assertion to verified citations, QC scores, and evaluation run metrics.
- **Validation Criteria:** 100% of cited statements link to valid database records.

---

## 4. Rate Limiting, Cost Management & Token Budgets

To operate indefinitely on the free tier of Google Gemini 2.5 Flash without incurring costs, the pipeline implements strict client-side quota governance.

### 4.1 Free-Tier Limits & Engine Quotas

| Parameter | Gemini 2.5 Flash Free-Tier Limit | Engine Safety Threshold | Operational Policy |
| :--- | :--- | :--- | :--- |
| **Requests Per Minute (RPM)** | 15 RPM | **10 RPM** (66% of limit) | Leaky-bucket rate limiter with 6-second inter-request delay |
| **Tokens Per Minute (TPM)** | 1,000,000 TPM | **200,000 TPM** | Token pre-calculation before dispatch; request queueing |
| **Requests Per Day (RPD)** | 1,500 RPD | **1,000 RPD** | Daily quota tracker with persistent counter in SQLite |
| **Monetary Budget** | **₹0.00 / $0.00** | **₹0.00 / $0.00** | Zero paid fallback; billing alerts set to $0 |

### 4.2 Token Budget Allocation per Stage

| Pipeline Stage | Avg Input Tokens | Avg Output Tokens | Total Tokens / Record | Daily Capacity @ 1000 RPD |
| :--- | :--- | :--- | :--- | :--- |
| Stage 5 (Relevance Filter) | 250 | 30 | 280 tokens | 1,000 checks/day |
| Stage 7 (Structured Extraction) | 650 | 450 | 1,100 tokens | 500 records/day |
| Stage 13 (Insight Synthesis) | 1,200 | 500 | 1,700 tokens | 50 themes/day |
| Stage 14 (Opportunity Generation)| 1,500 | 600 | 2,100 tokens | 25 opportunities/day |

### 4.3 Retry Strategy & Exponential Backoff

When Google Gemini returns HTTP 429 (Too Many Requests) or HTTP 503 (Service Unavailable):
1. **Initial Backoff:** Wait $2^{\text{attempt}} \times 1,000\,\text{ms} + \text{jitter}(0, 500\,\text{ms})$.
2. **Maximum Attempts:** 3 retries.
3. **Circuit Breaker:** If 3 consecutive requests return 429, pause all AI dispatches for 120 seconds.
4. **Queue Persistence:** Unprocessed records remain safely stored in SQLite / Supabase queue with status `QUEUED_PENDING_QUOTA`.

---

## 5. Deterministic Rule-Based Fallback Engine

When the Gemini API is unreachable, quota is exhausted, or offline testing is conducted, the engine automatically switches to local deterministic extractors.

```typescript
export interface FallbackExtractionResult {
  serviceCategory: string;
  journeyStage: string;
  frictionCategory: string;
  repeatBlockerSeverity: number;
  evidenceSpans: Array<{ exactText: string; spanType: string }>;
}

export function executeDeterministicFallback(text: string): FallbackExtractionResult {
  const lower = text.toLowerCase();
  
  // Category heuristic
  let serviceCategory = 'OTHER';
  if (/ac|air conditioner|cooling|filter|compressor/.test(lower)) serviceCategory = 'AC_APPLIANCE';
  else if (/clean|bathroom|kitchen|sofa|deep clean/.test(lower)) serviceCategory = 'CLEANING';
  else if (/salon|facial|waxing|haircut|massage|spa/.test(lower)) serviceCategory = 'SALON_SPA';
  else if (/plumber|leak|pipe|electrician|switch|carpenter/.test(lower)) serviceCategory = 'REPAIR_MAINTENANCE';

  // Journey stage heuristic
  let journeyStage = 'POST_SERVICE';
  if (/book|app|slot|cancel|schedule/.test(lower)) journeyStage = 'PRE_BOOKING';
  else if (/arrive|late|delay|reached|otp/.test(lower)) journeyStage = 'DELIVERY';
  else if (/repeat|again|second time|next booking/.test(lower)) journeyStage = 'REBOOKING';

  // Friction category heuristic
  let frictionCategory = 'SERVICE_QUALITY';
  if (/charge|expensive|extra|hidden|bill|overcharge/.test(lower)) frictionCategory = 'PRICING_SURCHARGES';
  else if (/late|delay|wait|reschedule|no show/.test(lower)) frictionCategory = 'TIMING_DELAYS';
  else if (/rude|behavior|professional|mess|unskilled/.test(lower)) frictionCategory = 'PROFESSIONAL_CONDUCT';
  else if (/warranty|guarantee|redo|complaint|support/.test(lower)) frictionCategory = 'WARRANTY_SUPPORT';

  return {
    serviceCategory,
    journeyStage,
    frictionCategory,
    repeatBlockerSeverity: /terrible|worst|never|scam|fraud/.test(lower) ? 5 : 3,
    evidenceSpans: []
  };
}
```

---

## 6. Prompt Engineering & JSON Schema Enforcement

### Stage 7: Structured Extraction System Prompt

```text
You are a Lead Product Researcher and NLP Data Architect for Urban Company's Consumer Growth intelligence system.
Your job is to analyze verbatim customer feedback and extract structured dimensions related to 90-day repeat service booking behavior.

ABSOLUTE GROUNDING RULE:
Extract evidence spans ONLY by quoting exact substrings present in the input text. Do not paraphrase, summarize, or alter capitalization or punctuation. If no evidence exists for an aspect, return an empty array.

Return ONLY a valid JSON object matching this schema:
{
  "serviceCategory": "AC_APPLIANCE" | "CLEANING" | "SALON_SPA" | "REPAIR_MAINTENANCE" | "OTHER",
  "journeyStage": "DISCOVERY" | "PRE_BOOKING" | "SERVICE_DELIVERY" | "POST_SERVICE" | "REBOOKING",
  "frictionCategory": "SERVICE_QUALITY" | "PRICING_SURCHARGES" | "TIMING_DELAYS" | "PROFESSIONAL_CONDUCT" | "APP_UX" | "WARRANTY_SUPPORT" | "NONE",
  "repeatBlockerSeverity": 1 | 2 | 3 | 4 | 5,
  "confidenceScore": float between 0.0 and 1.0,
  "explanation": "Brief 1-sentence justification",
  "evidenceSpans": [
    {
      "exactText": "verbatim substring from input",
      "spanType": "FRICTION" | "PRAISE" | "INTENT_SIGNAL" | "REPEAT_BLOCKER"
    }
  ]
}
```
