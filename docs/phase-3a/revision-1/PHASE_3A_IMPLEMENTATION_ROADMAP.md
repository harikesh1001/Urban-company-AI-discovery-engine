# Phase 3A — Implementation Roadmap (Revision 1.1: Pre-3B Targeted Plan)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-ROAD-3A-010-R1.1`  
**Document Version:** 2.1.0 (Targeted Pre-Phase 3B Corrections Applied)  
**Current Anchor Date:** December 1, 2026 (IST)  
**Hard Assignment Deadline:** **December 13, 2026, 3:59 PM IST** (12 Calendar Days Remaining)  
**Budget Constraint:** ₹0.00 / $0.00  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Strategic Architecture Corrections Included in This Plan

1. **Separate Qualitative Deliverables:** The assignment's **5–6 genuine exploratory customer interviews** (`DISCOVERY_INTERVIEW`, Dec 1–8) are planned, recruited, run, and reported completely independently from the **3+ genuine target-user MVP usability tests** (`MVP_USABILITY_TEST`, Dec 9–11).
2. **19-Entity Assignment MVP Scope (Retaining 31-Entity Conceptual Model):** Implement strictly the 19 core models prioritizing provenance (`Source`, `SourceCollectionRun`, `SourceRecord`, `SourceOccurrence`), spans (`EvidenceSpan`), classification & review (`AIClassification`, `HumanReview`), themes/questions/insights/opportunities (`ResearchTheme`, `ThemeVersion`, `ThemeEvidence`, `ResearchQuestion`, `ResearchInsight`, `InsightEvidence`, `ProductOpportunity`, `OpportunityEvidence`), and the Evidence Log (`GoldenSetRecord`, `EvaluationRun`, `EvaluationResult`, `AIInteractionLog`). Defer all 12 nonessential overhead tables.
3. **Exact `SourceOccurrence` Citation Resolution:** Every `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and Copilot citation MUST store and resolve **`sourceOccurrenceId`** (original platform + canonical `sourceUrl` + `publishedAt`) alongside `evidenceSpanId`, even when canonical content is deduplicated.
4. **Read-Only Public Deployment (`READ_ONLY_PUBLIC_MODE=true`):** Public Vercel URL exposes read-only `GET` views (and strictly read-only Copilot query) of validated data only; all researcher ingestion, review, and curation stay local (or behind local/protected env guards). Zero custom multi-role auth UI/tables built.
5. **Single PostgreSQL Prisma Provider:** Recommend **PostgreSQL (`provider = "postgresql"`)** on Supabase Free Tier as the single Prisma datasource once verified in **Phase 3B Stage 1**. Zero parallel SQLite application schema maintained.
6. **Parallel Research Starting Day 1:** Genuine Urban Company public evidence collection and customer interview recruitment begin **immediately on Dec 1**—never waiting until the software engine is finished.

---

## 2. Dual-Track Critical Path Schedule (Dec 1 – Dec 13, 2026)

```mermaid
gantt
    title Backward-Planned 12-Day Execution Schedule (Hard Freeze: Dec 13, 12:00 PM IST)
    dateFormat  YYYY-MM-DD
    section Track A: Research & Primary Users (Parallel Day 1!)
    Recruit 5-6 Discovery Interviewees & Collect UC Public URLs :crit, 2026-12-01, 3d
    Execute 5-6 Discovery Interviews (Separate Protocol)        :crit, 2026-12-03, 5d
    Verify 30-50 UC Public Occurrences + Build Public Gold Set  :crit, 2026-12-04, 4d
    Recruit & Execute >=3 Target-User MVP Usability Tests       :crit, 2026-12-09, 3d

    section Track B: Phase 3B Small Verifiable Stages (Dec 1-6)
    3B-1 Verify Supabase Postgres + Push 19-Entity Schema       :crit, 2026-12-01, 2d
    3B-2 Taxonomy/Scoring Refactor + PII & SourceOccurrence Ingest :2026-12-02, 2d
    3B-3 Verify Gemini Free Tier + Extraction/Span/Fallback     :crit, 2026-12-04, 2d
    3B-4 Researcher Review CLI/UI + AIInteractionLog            :2026-12-05, 2d

    section Track C: Phase 3C Insights & Copilot (Dec 7-10)
    3C-1 Evidence Grouping + ThemeVersion + Exact Occ Citations :crit, 2026-12-07, 2d
    3C-2 ResearchQuestion + FTS Copilot (INSUFFICIENT_EVIDENCE) :crit, 2026-12-08, 2d
    3C-3 Validated Insights, 5-Factor Opps & Prototype Probe    :2026-12-09, 2d

    section Track D: Phase 3D Eval, Read-Only Deploy & QA (Dec 10-13)
    3D-1 Genuine Gold Set Eval + QC-01..10 Check                :2026-12-10, 2d
    3D-2 Read-Only Public Vercel Deploy + Write-Block Audit     :crit, 2026-12-11, 2d
    3D-3 Final Submission QA & Hard Freeze (12:00 PM IST)       :crit, 2026-12-13, 1d
```

### Critical Path Analysis
Any slippage on the **6 critical-path gates** directly threatens the December 13, 3:59 PM IST deadline:
1. **`CP-1` (Dec 1–2): Supabase Free-Tier Connectivity Verification + 19-Model PostgreSQL Schema Push.** *(Blocks all persistence, ingestion, and deployment.)*
2. **`CP-2` (Dec 1–4): Parallel Genuine UC Public Evidence Collection & Discovery Interview Recruitment.** *(Cannot wait for UI; app is empty and unvalidated without real records and 5–6 real participants.)*
3. **`CP-3` (Dec 4–5): Live Gemini 2.5 Flash Free-Tier Probe + Span Validation & Fallback Tagging.** *(Blocks classifying collected evidence before Dec 6.)*
4. **`CP-4` (Dec 7–9): Exact `SourceOccurrence` Citation Wiring + FTS Copilot + Validated Insights.** *(Needed before finalizing MVP concept for usability testing.)*
5. **`CP-5` (Dec 9–11): Genuine 3+ Target-User MVP Usability Tests + Genuine Gold Set Evaluation.** *(Core PM assignment deliverables; requires calendar coordination with real users.)*
6. **`CP-6` (Dec 11–13): Isolated Read-Only Public Vercel Deployment Verification + Dec 13, 12:00 PM Hard Freeze.** *(Leaves 3h 59m buffer before 3:59 PM IST submission.)*

---

## 3. Small, Independently Verifiable Phase 3B Execution Stages

Phase 3B is decomposed into **four small stages**, each producing passing tests and inspectable artifacts before moving to the next:

### Stage 3B-1: Single PostgreSQL Provider Verification & 19-Entity Core Schema (Dec 1–2)
- **Scope:**
  - Verify Supabase Free Tier PostgreSQL availability, SSL connection, and free 500MB instance connectivity (Fallback only if Supabase fails availability check: local Postgres + re-evaluate public static/JSON fallback).
  - Refactor `prisma/schema.prisma` from legacy Groww SQLite to single **`provider = "postgresql"`** implementing strictly the **19 core MVP models** (explicit `sourceOccurrenceId` citations on junctions; `primaryResearchType` on interview/usability sessions; zero multi-role auth tables).
  - Run `npx prisma db push` against dedicated Supabase Urban Company project (never touching parent devotional DB).
- **Independent Verification Gate:**
  - `npx prisma validate` exits 0; PostgreSQL connection verified via `/api/health` test script; `tests/unit/database_isolation.test.ts` remains 100% green (`npm test`).

### Stage 3B-2: Domain Refactor, Bounded PII Scrubber & `SourceOccurrence` Ingestion (Dec 2–4)
- **Scope:**
  - Refactor `src/lib/schemas.ts` (Urban Company multi-label tags + 7-value `customerRelationshipType` + 7-value `reportedRepeatBehavior`) and `src/lib/scoring.ts` (5-factor `25%/25%/20%/15%/15%` prioritization model).
  - Implement in-memory sanitization service (bounded regexes removing PII *before* DB persistence, discarding raw string immediately, storing `rawContentSha256` + `sanitizedContent`).
  - Implement ingestion/deduplication pipeline creating canonical `SourceRecord` + preserved **`SourceOccurrence`** (`sourceUrl`, `sourceId`, `externalRecordId`, `publishedAt`, `collectedAt`), setting `provenanceTier = 'UNVERIFIED_PUBLIC_CANDIDATE'` ONLY.
- **Parallel Research Action:** Collect first **25–40 authentic Urban Company public records** (App Store iTunes RSS + inspected Google Play / Reddit reviews) + recruit & start **5–6 genuine Discovery Interviews** (`DISCOVERY_INTERVIEW`).
- **Independent Verification Gate:**
  - Unit & integration tests confirm: duplicate content creates 1 `SourceRecord` + 2 preserved `SourceOccurrence` URLs; legitimate words like `"kitchen floor"` survive sanitization; HTTP 200 fetch never promotes to `VERIFIED_PUBLIC`.

### Stage 3B-3: Gemini 2.5 Flash Free-Tier Verification, Span Integrity & Explicit Fallback (Dec 4–5)
- **Scope:**
  - Execute live probe against `@google/genai` `gemini-2.5-flash` using free-tier API key; confirm RPM/TPM throttling (`<= 10 RPM`) and zero billing config.
  - Implement structured extraction + deterministic character-offset substring verification (`EvidenceSpan`) + explicit **`DETERMINISTIC_FALLBACK`** tagging (`confidenceScore = null`, `reviewStatus = 'REQUIRES_HUMAN_REVIEW'`).
  - Implement `AIInteractionLog` append-only persistence for every AI call and fallback execution.
- **Independent Verification Gate:**
  - Integration tests pass with mocked rate-limit 429 fallback + synthetic fixture smoke test (`SYN-01`..`SYN-20` explicitly isolated as `SYNTHETIC_TEST_FIXTURE`), AND live batch successfully classifies ingested real UC records into `AIClassification` + `AIInteractionLog`.

### Stage 3B-4: Local Researcher Review Workflow, Discovery Interview Intake & First Verified Corpus (Dec 5–6)
- **Scope:**
  - Build local researcher verification/review interface (Next.js local admin route or local CLI + `READ_ONLY_PUBLIC_MODE` server guard) to complete the **6-point inspection** and submit `HumanReview` + semantic `claimSupportAuditStatus`.
  - Complete **5–6 genuine customer Discovery Interviews** (redacted notes tagged `DISCOVERY_INTERVIEW`, minimal consent metadata only, zero signed consent forms stored).
- **Independent Verification Gate:**
  - Database holds $\ge 30$ genuine `VERIFIED_PUBLIC` UC records (with verified `SourceOccurrence` URLs) + **5–6 `DISCOVERY_INTERVIEW`** records, all human-reviewed; zero synthetic records counted in research queries; `npm run build` compiles cleanly.

---

## 4. Subsequent Phase 3C & Phase 3D Summary (Dec 7 – Dec 13)

- **Phase 3C (Dec 7–10):**
  - **3C-1 (Dec 7–8):** Deterministic tag-tuple evidence grouping + `ResearchTheme` (`EXPLORATORY` vs `VALIDATED` promotion gate, `ThemeVersion` mutation log, `ThemeEvidence` pinned to `evidenceSpanId` + exact `sourceOccurrenceId`).
  - **3C-2 (Dec 8–9):** PostgreSQL FTS + structured filter retrieval, `ResearchQuestion` tracker, Guided Copilot (separating Observation / AI Interpretation / Researcher Interpretation / Hypothesis / Unknown; returning `INSUFFICIENT_EVIDENCE` cleanly; retrieving counterevidence + exact `sourceOccurrenceId` citations).
  - **3C-3 (Dec 9–11):** Synthesize validated `ResearchInsight` & `ProductOpportunity` (5-factor scored); build lightweight interactive MVP probe; **conduct 3+ genuine target-user MVP usability tests** (`MVP_USABILITY_TEST`, distinct from the 5–6 discovery interviews) and attach via `OpportunityEvidence`.
- **Phase 3D (Dec 10–13):**
  - **3D-1 (Dec 10–11):** Build genuine `GoldenSetRecord` dataset ($\ge 20$ verified public records with full metadata; single-annotator vs verified 2-annotator status candidly logged), execute `EvaluationRun` (confusion matrix, Span Integrity, Human Claim-Support audit) + updated `QC-01..10` suite.
  - **3D-2 (Dec 11–12):** Deploy isolated Vercel project with **`READ_ONLY_PUBLIC_MODE=true`** connected to Supabase PostgreSQL; verify all mutation routes return HTTP 403 publicly and zero Tier 2/raw log/synthetic contamination exists.
  - **3D-3 (Dec 13, 09:00–12:00 IST):** Final submission QA, walkthrough verification, parent project regression check, **hard freeze by 12:00 PM IST**, submit prior to **3:59 PM IST**.

---

## 5. Priority Triage & Dependency Status Audit

| Bucket | Deliverables Included |
| :--- | :--- |
| **Must-Have (Before Dec 13, 3:59 PM IST)** | 19-entity PostgreSQL schema; 30–50 verified UC public records + exact `SourceOccurrence` URLs; 5–6 genuine Discovery Interviews (separate deliverable); PII sanitization + human verification/review; Grouping + `ThemeVersion` + `ResearchQuestion` + Validated Insights/Opps; FTS Copilot with `INSUFFICIENT_EVIDENCE` & counterevidence; Genuine Gold Set Evaluation + `AIInteractionLog`; **3+ genuine MVP Usability Tests** (separate deliverable); Read-only public Vercel deploy; Final QA. |
| **Should-Have (If Time Permits Dec 11–12)** | Genuine 2nd human annotator on Gold Set; 1-click Markdown audit dossier export. |
| **Deferred Beyond Submission** | Custom multi-role DB auth/OAuth & public write endpoints; 12 overhead conceptual entities (`ConversationThread`, 4 taxonomy tables, `User`, `AuditEvent`, etc.); Vector DB / `pgvector`; NER library; unattended Cloudflare-bypass scrapers. |

**Current Dependency Verification Status (Dec 1, 2026):**
- `IMPLEMENTED_AND_VERIFIED`: Workspace DB path isolation (`src/lib/db.ts`), URL attribution syntax (`src/lib/sourceVerification.ts`), baseline QC checks (`src/lib/quality_checks.ts`).
- `PENDING_VERIFICATION`: Supabase PostgreSQL free-tier availability & SSL push (verified Stage 3B-1); Gemini 2.5 Flash free-tier live quotas (verified Stage 3B-3); Read-only Vercel production deploy isolation (verified Stage 3D-2).
- `ASSUMPTION`: Availability of 5–6 discovery interviewees (Dec 1–8) and 3+ MVP usability testers (Dec 9–11) via real recruitment without fabrication.
