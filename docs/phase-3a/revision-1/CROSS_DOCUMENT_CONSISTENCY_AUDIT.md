# Cross-Document Consistency Audit (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-AUDIT-3A-R1`  
**Audit Date:** December 1, 2026  
**Scope:** Cross-check across all 12 documents in `docs/phase-3a/revision-1/` and baseline workspace files (`prisma/schema.prisma`, `src/lib/*`, `package.json`).

---

## 1. Terminology, Relationships & Constraints Checked

| Check Area | Cross-Document Alignment Verified | Resolution in `revision-1/` |
| :--- | :--- | :--- |
| **Entity Scope (31 Conceptual / 19 MVP)** | `DOMAIN_MODEL.md` vs `ER_DIAGRAM.md` vs `IMPLEMENTATION_ROADMAP.md` vs `DECISION_REGISTER.md` | **ALIGNED:** All 31 conceptual entities preserved; **19 core MVP models** scoped for Prisma (`Source`, `SourceCollectionRun`, `SourceRecord`, `SourceOccurrence`, `EvidenceSpan`, `AIClassification`, `HumanReview`, `ResearchTheme`, `ThemeVersion`, `ThemeEvidence`, `ResearchQuestion`, `ResearchInsight`, `InsightEvidence`, `ProductOpportunity`, `OpportunityEvidence`, `GoldenSetRecord`, `EvaluationRun`, `EvaluationResult`, `AIInteractionLog`), deferring 12 overhead tables. |
| **Traceability & Exact Occurrence Citations** | `ProductOpportunity` / `ResearchInsight` / `ThemeVersion` $\rightarrow$ `EvidenceSpan` + exact verified `SourceOccurrence` | **ALIGNED:** `ThemeEvidence`, `InsightEvidence`, `OpportunityEvidence`, and Copilot responses all require BOTH `evidenceSpanId` and **`sourceOccurrenceId`**, resolving exact platform & URL even on deduplicated texts. |
| **Deployment & Protection Model** | `SECURITY_AND_PRIVACY.md` vs `API_AND_SERVICE_BOUNDARIES.md` vs `IMPLEMENTATION_ROADMAP.md` | **ALIGNED:** Read-only public Vercel deployment (`READ_ONLY_PUBLIC_MODE=true`), zero public write endpoints (`HTTP 403`), zero custom multi-role auth built; researcher curation kept local. |
| **Primary Research Separation** | `EVIDENCE_AND_PROVENANCE_SPEC` vs `IMPLEMENTATION_ROADMAP` vs `ACCEPTANCE_CRITERIA` | **ALIGNED:** Separate protocols, `primaryResearchType` enums, and reporting sections for **5–6 Discovery Interviews (`DISCOVERY_INTERVIEW`)** vs **3+ MVP Usability Tests (`MVP_USABILITY_TEST`)**. |
| **Single Prisma Provider** | `ER_DIAGRAM` vs `DECISION_REGISTER` (ADR-01) vs `IMPLEMENTATION_ROADMAP` | **ALIGNED (Code Delta Exists):** Recommends `postgresql` (Supabase Free Tier verified in Stage 3B-1) as single Prisma provider—zero parallel SQLite app schema. Baseline `prisma/schema.prisma` currently still holds Groww SQLite tables until 3B-1. |
| **Deduplication & Provenance** | `EVIDENCE_AND_PROVENANCE_SPEC` vs `AI_PIPELINE_SPEC` vs `DOMAIN_MODEL` vs `ER_DIAGRAM` | **ALIGNED:** `UNIQUE(contentHash)` removed; non-unique index on `SourceRecord.contentHash` paired with `1:N` `SourceOccurrence` holding per-platform URLs, external IDs, publication dates, and verification status. |
| **Provenance Enum Consistency** | Specs vs `src/lib/schemas.ts` vs `prisma/schema.prisma` | **ALIGNED WITH NOTE:** All 5 tiers (`VERIFIED_PUBLIC`, `UNVERIFIED_PUBLIC_CANDIDATE`, `GENUINE_INTERVIEW_NOTE`, `RECONSTRUCTED_EXAMPLE`, `SYNTHETIC_TEST_FIXTURE`) align with `ProvenanceStatusEnum` in `src/lib/schemas.ts`. Note that baseline `src/lib/schemas.ts` also retains legacy aliases (`SYNTHETIC_FIXTURE`, `INTERVIEW_EVIDENCE`) and Groww lifecycle stages (`LifecycleStageEnum`) which must be updated in Phase 3B. |
| **Verification vs Reachability** | `EVIDENCE_AND_PROVENANCE_SPEC` vs `AI_PIPELINE_SPEC` vs `src/lib/sourceVerification.ts` | **ALIGNED:** Automated checks remain confined to reachability/syntax (`UNVERIFIED_PUBLIC_CANDIDATE` max); human inspection controls `VERIFIED_PUBLIC`. |
| **Multi-Label Themes** | `DECISION_REGISTER` (ADR-03) vs `DOMAIN_MODEL` vs `ER_DIAGRAM` vs `API` | **ALIGNED:** `ThemeClassification` replaces mandatory single-value theme category/stage columns; display hints are explicitly non-authoritative caches. |
| **Privacy Storage Rules** | `SECURITY_AND_PRIVACY` vs `DOMAIN_MODEL` vs `AI_PIPELINE_SPEC` | **ALIGNED:** `rawContent` is transient in memory only; `SourceRecord` persists `sanitizedContent` + `rawContentSha256`. |
| **5-Factor Opportunity Formula** | `ARCHITECTURE_OVERVIEW` vs `RESEARCH_LIFECYCLE` vs `DOMAIN_MODEL` vs baseline `src/lib/scoring.ts` | **ALIGNED ON TARGET SPEC / CODE DELTA IDENTIFIED:** Specs preserve 25% Severity / 25% Evidence Strength & Diversity / 20% Repeat Impact / 15% Addressability / 15% Feasibility. Note that baseline `src/lib/scoring.ts` still implements Groww's 4-weight formula (`0.35 E + 0.30 R + 0.20 F` divided by Effort). Updating `scoring.ts` in Phase 3B is explicitly required! |
| **Prisma Provider & JSON Types** | `ER_DIAGRAM` vs baseline `prisma/schema.prisma` (`sqlite` + `String`) | **IDENTIFIED FOR PHASE 3B:** Baseline `prisma/schema.prisma` uses `provider = "sqlite"` with JSON strings and Groww models (`FeedbackRecord`, `Classification`). Migration to Urban Company 31-entity model + PostgreSQL target must resolve clean dual-target Prisma handling in Phase 3B. |

---

## 2. Baseline Code vs. Revision 1 Delta Gaps (Requiring Phase 3B Updates)

Inspecting the actual codebase revealed four concrete deltas between baseline files at `a3a459e` and the Phase 3A Revision 1 target:
1. **`prisma/schema.prisma`:** Still contains the 9 Groww SIP tables (`FeedbackRecord`, `Classification`, `GoldenRecord`, `InterviewNote`, etc.). Must be migrated to the 31-entity Urban Company schema in Phase 3B.
2. **`src/lib/schemas.ts`:** Contains `LifecycleStageEnum` (`DISCOVERY_SETUP`, `EARLY_HABIT`, `MID_TENURE`, `ANNIVERSARY_CONTINUITY`) and `ContinuationOutcomeEnum` (`CONTINUING_ACTIVE`, SIP fields). Must be refactored to Urban Company multi-label schemas + 7-value `customerRelationshipType` & `reportedRepeatBehavior` in Phase 3B.
3. **`src/lib/scoring.ts`:** Implements the legacy Groww `[(0.35*E + 0.30*R + 0.20*F)*(1 - 0.15*C)] / Effort` formula + SEBI regulatory MCDR check. Must be updated to the Urban Company 5-factor formula (`0.25/0.25/0.20/0.15/0.15`) in Phase 3B.
4. **`src/lib/quality_checks.ts`:** Audits `RepresentativeRecordId` / `supportingRecordIds` at record level; in Phase 3B/3D it should be extended to also validate `EvidenceSpan` character offsets, `SourceOccurrence` provenance, and `SYNTHETIC_TEST_FIXTURE` exclusion.

---

## 3. Remaining Unresolved Questions (Decision Backlog for Phase 3B Stage 1)

*(Note: Public deployment auth and dual-DB Prisma questions are now RESOLVED via Pre-3B Corrections #4 and #5.)*

1. **Golden Set Size & Single vs. Dual Annotator Capacity:** With 12 days remaining and both **5–6 discovery interviews** and **3+ MVP usability tests** required, can a genuine independent second annotator annotate $\ge 20$ verified public records by Dec 10, or should `EvaluationRun` log `singleAnnotatorGoldSet: true` (`kappa = null`)?
2. **Public Source Acquisition Method under Bot Blocks:** Since automated scraping of Play Store / Reddit / X often triggers Cloudflare or rate blocks (`FAILED_BOT_CHALLENGE`), what blend of iTunes RSS XML (public JSON/XML), manually inspected browser capture + structured CSV import, and permitted APIs will yield 30–50 verified Urban Company records cleanly by Dec 4?
3. **Local Workstation Admin Workflow Triggering Against Supabase Free Tier:** Confirm whether researcher ingestion/review runs cleanly via `npm run dev` locally pointing to Supabase Postgres (or local script/CLI + local UI) while Vercel production runs identically built code with `READ_ONLY_PUBLIC_MODE=true`.
