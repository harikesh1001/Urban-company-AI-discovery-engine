# Evidence & Assumption Register (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-REG-3A-R1`  
**Audit Date:** December 1, 2026  
**Baseline Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Verified Codebase & Workspace Facts (`IMPLEMENTED_AND_VERIFIED`)

| Fact ID | Verified Statement | Evidence Source in Repository |
| :--- | :--- | :--- |
| **F-01** | Workspace `urban-company-discovery-engine/` exists at commit `a3a459e`, isolated from parent devotional app. | `git rev-parse HEAD`, `package.json` (`name: "urban-company-discovery-engine"`) |
| **F-02** | Database path isolation checks reject parent `prisma/dev.db` and require explicit opt-in for remote/prod DBs in dev. | `src/lib/db.ts`, `tests/unit/database_isolation.test.ts` (12 passing tests) |
| **F-03** | Decoupled QC engine (`QC-01`..`QC-10`), URL syntax/domain attribution (`sourceVerification.ts`), completeness/hash (`deduplication.ts`), and Zod schemas (`schemas.ts`) pass baseline unit tests. | `npx vitest run` (4 test files, 40/40 passing tests as of baseline verification) |
| **F-04** | Next.js minimal application shell (`src/app/page.tsx`, `layout.tsx`, `globals.css`) compiles with `next build` (Exit Code 0). | `npx next build` verification log |
| **F-05** | Parent devotional unit tests (`tests/unit`) remain green (16 files, 199/199 tests passing). | `npx vitest run --dir tests/unit` in parent root |
| **F-06** | Dependencies installed in `package.json` include `@google/genai`, `@prisma/client`, `next`, `papaparse`, `react`, `zod`, `vitest`; NO NER library and NO Auth library are installed. | `urban-company-discovery-engine/package.json` |

---

## 2. Synthetic Fixtures (`SYNTHETIC_TEST_FIXTURE`)

| Fixture Group | Original Mislabeling | Reclassified Status | Permitted Scope |
| :--- | :--- | :--- | :--- |
| **`SYN-01` through `SYN-20`** *(formerly `GB-01`..`GB-20`)* | Claimed to be 20 "hand-curated, verified public records" for a Golden Benchmark Set. | **`SYNTHETIC_TEST_FIXTURE`** (zero real URLs, IDs, or publication dates). | Unit testing, JSON parsing verification, deterministic span-offset alignment tests, fallback tests, UI rendering tests ONLY. Excluded from customer claims, theme counts, and genuine evaluation accuracy. |

---

## 3. Explicit Project Assumptions (`ASSUMPTION`)

| Assumption ID | Statement | Impact if False | Mitigation |
| :--- | :--- | :--- | :--- |
| **A-01** | Starting Dec 1, the lead researcher can collect, inspect, and verify 30–50 genuine Urban Company public records (via iTunes RSS, inspected Google Play reviews, Reddit, X) in parallel with Stage 3B code delivery. | Insufficient corpus volume for multi-source theme promotion ($\ge 3$ records across $\ge 2$ sources). | Focus first on reliable public iTunes App Store RSS feeds + manually verified Google Play web reviews + Reddit threads; keep themes honest or `INSUFFICIENT_EVIDENCE` where sparse. |
| **A-02** | Recruiting starts Dec 1–2 cleanly so **5–6 genuine Discovery Interviews** (`DISCOVERY_INTERVIEW`, Dec 2–8) AND **3+ distinct Target-User MVP Usability Tests** (`MVP_USABILITY_TEST`, Dec 9–11) finish before Dec 12. | Fails key qualitative PM assignment deliverables unless completed before freeze. | Begin outreach immediately on Dec 1 (never wait until software is done); keep separate participant/protocol schedules. |
| **A-03** | Urban Company internal anchor-cohort transaction logs are unavailable to this fellowship team. | 90-day repeat share cannot be measured empirically by the tool. | Engine explicitly reports 90-day cohort metric as `UNMEASURABLE_FROM_PUBLIC_EVIDENCE` and restricts findings to reported experiences and qualitative hypotheses. |
| **A-04** | Corpus volume before Dec 13 will stay in the ~40–250 record range. | If scaled $> 2,000$ records, FTS + tag-tuple grouping could become noisy. | Deferred embeddings/vector DB cleanly; architecture remains modular if future scaling is needed post-submission. |

---

## 4. Items Pending Technical Verification (`PENDING_VERIFICATION`)

| Item ID | Dependency / Capability | Why Still Unverified | Target Verification Date |
| :--- | :--- | :--- | :--- |
| **PV-01** | Google Gemini 2.5 Flash free-tier live API access, RPM/TPM/RPD quotas on active project key | `@google/genai` is installed, but no live Gemini extraction service or API quota probe exists in `urban-company-discovery-engine/src/`. | Dec 3–4, 2026 (Phase 3B) |
| **PV-02** | Supabase PostgreSQL Free Tier connection, Prisma migration (`db push`), and `tsvector` FTS index | Current `prisma/schema.prisma` is SQLite Groww baseline; Supabase project not yet linked or migrated. | Dec 2–3, 2026 (Phase 3B) |
| **PV-03** | Read-only public deployment guard (`READ_ONLY_PUBLIC_MODE=true`) cleanly blocking writes (`HTTP 403`) & Tier 2/raw logs | No `/api/*` routes or env guard implemented yet in baseline codebase; zero custom multi-role auth planned unless required. | Stage 3B-4 & Stage 3D-2 |
| **PV-04** | Independent Vercel deployment (`urban-company-discovery-engine`) isolated from `jayshu-seven-days-of-shasti` | Not yet created or deployed on Vercel. | Dec 11–12, 2026 (Phase 3D) |
| **PV-05** | Availability of a genuine independent second human annotator for the Gold Set | Unknown human availability before Dec 10; never fabricate a second annotator. | Dec 8–10, 2026 |

---

## 5. Unsupported Claims & Defects Removed in Revision 1

| Removed Item | Original Location | Reason Removed |
| :--- | :--- | :--- |
| Accuracy metrics: `82.4% to 98.6%`, `74.1% to 92.5%`, `61.0% to 89.4%` | `PHASE_3A_EVALUATION_AND_EVIDENCE_LOG.md` (v1.0) | Unsubstantiated numbers with zero corresponding evaluation runs or logs in the codebase. |
| Claims of `"Zero Hallucination Tolerance"` / `"zero hallucinated quotes"` guarantees | `AI_PIPELINE_SPEC.md`, `RESEARCH_LIFECYCLE.md` (v1.0) | Verbatim substring checks prevent quote fabrication, NOT semantic hallucination or overstated causal inferences. |
| Automated HTTP 200 / hash check promotion to `VERIFIED_PUBLIC` | `EVIDENCE_AND_PROVENANCE_SPEC.md` (v1.0) | Conflated technical reachability with epistemic authenticity and contextual verification. |
| Claim of an `"NER pipeline"` in Stage 4 PII scrubber | `SECURITY_AND_PRIVACY.md` (v1.0) | Zero NER dependency exists in `package.json`; overclaimed implementation beyond regex heuristics. |
| `"Strict compliance with DPDPA (2023)"` | `SECURITY_AND_PRIVACY.md` (v1.0) | Documentation of privacy controls is not legal compliance certification. |
| Infrastructure checklist marked `"VERIFIED"` for unbuilt SQLite/Gemini/Next/Vercel flows | `IMPLEMENTATION_ROADMAP.md` (v1.0) | Confused target architectural design with verified runtime operation. |
| December 20, 2026 milestone dates | `IMPLEMENTATION_ROADMAP.md` (v1.0) | Exceeded the hard December 13, 2026, 3:59 PM IST submission deadline by 7 days. |
