# Phase 3A — Objectively Testable Acceptance Criteria (Revision 1.1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-ACPT-3A-012-R1.1`  
**Document Version:** 2.1.0 (Targeted Pre-Phase 3B Corrections Applied)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Critical Distinction: Specification vs. Implementation Readiness

- **Phase 3A Specification Acceptance:** Confirms internal consistency across revised architecture docs (`revision-1/`). **Does NOT mean application features are built.**
- **Phase 3B–3D Implementation Acceptance:** Evaluated per small stage using real automated tests, live dependency verification logs, and human audit checks before **December 13, 2026, 3:59 PM IST**.

---

## 2. Phase 3B Stage Verification Criteria (Small Independent Gates)

### Gate 3B-1: Single PostgreSQL Provider & 19-Entity MVP Scope
| ID | Requirement | Test Method | Expected Result | Required Evidence | Mode |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **AC-3B-01** | Supabase PostgreSQL verified & used as single Prisma provider (no parallel SQLite app schema) | Inspect `prisma/schema.prisma` datasource & execute `npx prisma db push` + live DB ping | `provider = "postgresql"`; all **19 core MVP models** pushed cleanly; zero parallel SQLite app schema | `prisma/schema.prisma` diff + successful `db push` log | Automated |
| **AC-3B-02** | Parent devotional DB isolation preserved | Run `tests/unit/database_isolation.test.ts` + parent unit tests | 100% pass; parent `prisma/dev.db` access still rejected | Vitest output from both workspaces | Automated |

### Gate 3B-2: Exact `SourceOccurrence` Preservation & Bounded PII Scrubbing
| ID | Requirement | Test Method | Expected Result | Required Evidence | Mode |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **AC-3B-03** | Duplicate text preserves distinct `SourceOccurrence` platform & URL | Ingest identical review text across 2 platforms (`REDDIT` URL A, `GOOGLE_PLAY` URL B) | 1 canonical `SourceRecord` + 2 `SourceOccurrence` rows keeping distinct URLs, dates & sources | Vitest integration test log | Automated |
| **AC-3B-04** | Every citation resolves to exact verified `SourceOccurrence` even on deduplicated records | Link `ThemeEvidence`/`InsightEvidence`/`OpportunityEvidence` to deduplicated span citing Occurrence B | Citation DTO outputs exact Occurrence B `platform`, `sourceUrl`, `publishedAt`—never ambiguous or overwritten by Occurrence A | Citation lineage test + JSON assertion | Automated |
| **AC-3B-05** | Bounded PII sanitizer scrubs raw PII in memory & preserves legitimate text | Ingest `"Kitchen floor leaked at Flat 402. Call 9876543210 or user@test.com"` | `"Kitchen floor leaked at [UNIT_REDACTED]. Call [PHONE_REDACTED] or [EMAIL_REDACTED]"`; raw input discarded; `floor` preserved | Vitest sanitization test output | Automated |
| **AC-3B-06** | Automated reachability never auto-promotes to `VERIFIED_PUBLIC` | Submit live HTTPS candidate URL without researcher action | `provenanceTier === 'UNVERIFIED_PUBLIC_CANDIDATE'`; excluded from validated/public views | Vitest assertion | Automated |

### Gate 3B-3 & 3B-4: Gemini Free-Tier, Span Integrity, Fallback & Researcher Review
| ID | Requirement | Test Method | Expected Result | Required Evidence | Mode |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **AC-3B-07** | Live Gemini 2.5 Flash free-tier verification & transparent fallback separation | Execute live free-tier classification probe + simulated HTTP 429 fallback test | Live call populates `AIInteractionLog` (`AI_CANDIDATE`); 429 fallback stamps `classificationSource === 'DETERMINISTIC_FALLBACK'`, `confidenceScore === null`, `reviewStatus === 'REQUIRES_HUMAN_REVIEW'` | Probe log + Vitest fallback output | Automated + Manual |
| **AC-3B-08** | Span Integrity separated from Claim Support + no false churn inference | Classify `"Technician arrived late, awful experience"` without repeat mention | Substring offset matches exactly; `reportedRepeatBehavior === 'NO_REPEAT_INFORMATION'`; `claimSupportAuditStatus` stays `UNAUDITED` until human check | Extraction integration test | Automated |

---

## 3. Phase 3C & 3D Acceptance Criteria (Research, Copilot, Read-Only Deploy & Eval)

| ID | Requirement | Test Method | Expected Result | Required Evidence | Mode |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **AC-3C-01** | Separate **5–6 Discovery Interviews** vs **3+ MVP Usability Tests** | Query DB grouped by `primaryResearchType` + audit session logs | `DISCOVERY_INTERVIEW` count $\in [5,6]$ with discovery protocol; `MVP_USABILITY_TEST` count $\ge 3$ with task usability protocol; zero shared counts or signed PDF consent files | DB summary query + anonymized session briefs | Manual |
| **AC-3C-02** | FTS Copilot returns `INSUFFICIENT_EVIDENCE` & cites `sourceOccurrenceId` + counterevidence | Run 10-question benchmark (including unanswerable query & disputed friction query) | Returns `INSUFFICIENT_EVIDENCE` on unsupported query; valid answers cite exact `sourceOccurrenceId` + `platform` + `sourceUrl` + counterevidence | Copilot benchmark log | Automated + Manual |
| **AC-3C-03** | Validated Insights, `ResearchQuestion` tracking & 5-Factor Opportunities use authentic evidence only | Audit DB + run upgraded `QC-01..10` | Zero `SYNTHETIC_TEST_FIXTURE` or `UNVERIFIED_PUBLIC_CANDIDATE` rows in validated findings; `ThemeVersion` preserves mutation history | `QC-01..10` JSON audit report | Automated |
| **AC-3D-01** | Genuine Public Gold Set evaluated without fabricated metrics | Execute `EvaluationRun` on $\ge 20$ verified public records | Outputs `GENUINE_PUBLIC_GOLD_SET`, per-class sample counts, confusion matrix, Span Integrity %, Human Claim-Support %, honest annotator mode (`singleAnnotator` if 1) | `EvaluationRun` report | Automated + Manual |
| **AC-3D-02** | Read-only public deployment blocks mutations & custom multi-role auth unnecessary | Send unauthenticated `POST`/`PATCH`/`DELETE` requests to deployed Vercel `/api/*` & check public `GET` responses | Write routes return `HTTP 403`; public responses omit Tier 2 candidates, `SYNTHETIC_TEST_FIXTURE` metrics, and raw `AIInteractionLog` prompts | Production HTTP smoke-test curl log | Automated |
