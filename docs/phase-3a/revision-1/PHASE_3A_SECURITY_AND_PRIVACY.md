# Phase 3A — Security & Privacy Specification (Revision 1)

**Urban Company Consumer Growth AI Discovery Engine**  
**Document ID:** `UC-SEC-3A-008-R1`  
**Document Version:** 2.0.0 (Controlled Revision `3A-R3`)  
**Phase:** 3A (Technical Architecture & Specification — Specification Only)  
**Baseline Git Commit:** `a3a459ec24a45df4a57b59acb54e44473961b16b`

---

## 1. Executive Summary & Privacy Design Corrections

Revision 1 (`3A-R3`) fixes five critical security and privacy contradictions in the initial draft:
1. **Resolved Raw Content Persistence Contradiction:** Unsanitized `rawContent` is **never written to disk** in `SourceRecord`. Sanitization executes synchronously in memory before persistence; only `sanitizedContent` and an irreversible integrity hash (`rawContentSha256`) are saved.
2. **Fixed Overly Broad Address Regex:** Replaced the greedy address regex that stripped legitimate complaint text after common English words (`floor`, `block`) with bounded structural unit identifiers.
3. **Removed Unimplemented NER Claims:** Removed false claims of an active NER pipeline. Current sanitization relies strictly on deterministic regex and explicit salutation/attribution heuristics; NLP/NER packages remain uninstalled and deferred.
4. **Accurate Regulatory Posture:** Removed claims of legal DPDPA certification. The system is **designed with relevant privacy principles (data minimization, purpose limitation, pseudonymization, erasure workflows) in mind; this specification and prototype do not constitute a legal compliance audit or certification.**
5. **Separated Authentication/Authorization from Input Validation:** Clarified that Zod schemas perform payload shape validation ONLY, while server-side authentication and RBAC enforcement control data access and isolate `PUBLIC_DEMO_VIEWER` users from restricted records.

---

## 2. Exact Data Lifecycle: Collected, Sanitized, Persisted, Discarded

| Lifecycle Stage | Exact Data Handled | Storage / Retention Rule | Who Can Access |
| :--- | :--- | :--- | :--- |
| **1. Transient Intake (In-Memory Only)** | Raw scraped/pasted review text, raw platform username/handle, external post ID, URL, publication date. | **NEVER persisted to DB.** Held solely in Node.js request memory during Stage 3–4 execution (`< 50ms`), then garbage-collected. | Server ingestion worker memory only. |
| **2. In-Memory Sanitization** | Scrubs emails, 10-digit Indian phone numbers, order/booking IDs, bounded apartment/unit tokens, explicit `"my name is X"` / `"technician X"` names. Keys raw handle via `HMAC-SHA256(sourceKey + ":" + handle, PSEUDONYM_SALT)`. | Computes `rawContentSha256` + `contentHash`. Discards original handle and raw PII string immediately. | Automated deterministic sanitizer only. |
| **3. Primary Database Persistence** | `SourceRecord.sanitizedContent`, `SourceOccurrence` (`sourceUrl`, `externalRecordId`, `authorPseudonym` [8-char HMAC], `publishedAt`, `collectedAt`), redacted metadata, classifications, evidence spans. | Retained for active 24-month research window. Unverified Stage-4 candidates (`UNVERIFIED_PUBLIC_CANDIDATE`) auto-purged if unpromoted after **90 days** in production staging. | Controlled strictly by server-side RBAC role checks (`PUBLIC_DEMO_VIEWER` vs `RESEARCHER_REVIEWER`). |
| **4. First-Party Interviews & MVP Tests (`GENUINE_INTERVIEW_NOTE`)** | Anonymized session notes, target-user MVP observations, `participantPseudonym`, **minimum consent metadata ONLY** (`consentRecorded: Boolean`, `consentCapturedAt`, `researchProtocolVersion`). | **NEVER store signed consent forms, audio/video files, phone numbers, or real emails/names** in the application database or workspace. | Full notes gated to `RESEARCHER_REVIEWER` / `SYSTEM_ADMIN`; only published redacted insight excerpts exposed to `PUBLIC_DEMO_VIEWER`. |
| **5. Tombstone & Deletion Protocol** | Triggered on takedown/erasure request or admin cleanup. | Replaces `sanitizedContent` with `'[TOMBSTONED_REMOVED]'`, cascades detachment of `EvidenceSpan` quotes, retains `rawContentSha256` on suppression blocklist to prevent accidental re-ingestion. | Executed only by `SYSTEM_ADMIN`, recorded in `AuditEvent`. |

---

## 3. Corrected PII Sanitization Rules (No Over-Redaction, No Fake NER)

Implementation uses **deterministic regex and bounded contextual patterns only** (building directly on `src/lib/deduplication.ts` `sanitizePii`). No external NER dependency is installed or assumed.

| PII Category | Exact Bounded Pattern Specification | Replacement | Preserves Legitimate Content? |
| :--- | :--- | :--- | :--- |
| **Email Addresses** | `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b` | `[EMAIL_REDACTED]` | Yes (matches existing `deduplication.ts`). |
| **Indian Mobile Numbers** | `(?:\+91[-\s]?|91[-\s]?|0)?[6-9]\d{4}[-\s]?\d{5}\b` | `[PHONE_REDACTED]` | Yes (avoids stripping short numbers like `"399"` or `"40 mins"`). |
| **Booking / Transaction IDs** | `\b(?:UC|ORD|BKG|BK|TXN|INV)[-\s]?[A-Z0-9]{6,14}\b` | `[ORDER_ID_REDACTED]` | Yes (case-sensitive prefix + >=6 char ID avoids ordinary words). |
| **Bounded Unit / Society Tokens** | `\b(?:[Ff]lat\|[Aa]pt\|[Aa]partment\|[Vv]illa\|[Hh]ouse)\s*(?:[Nn]o\.?\|#)?\s*[A-Z]?\d{1,5}(?:[-\/][A-Z0-9]{1,4})?\b` and `\b(?:[Tt]ower\|[Bb]lock\|[Ss]ector\|[Pp]hase)\s+[A-Z0-9]{1,4}\b` | `[UNIT_REDACTED]` | **Fixed (`3A-R3-E`):** Will NOT strip `"kitchen floor got wet"` or `"block the drain"`. |
| **Explicit Self/Partner Names** | `(?:my name is\|i am\|this is)\s+([A-Z][a-z]{2,20}(?:\s+[A-Z][a-z]{2,20})?)\b` and `(?:technician\|beautician\|plumber\|electrician\|cleaner)\s+(?:named\s+)?([A-Z][a-z]{2,20})\b` | `[NAME_REDACTED]` / `[PARTNER_NAME_REDACTED]` | Bounded length + explicit cue phrase prevents false stripping of common nouns/sentences. |

**Source-Scoped Pseudonymization:**
$$\text{authorPseudonym} = \text{sourceKey} + \text{"\_"} + \text{HMAC-SHA256}(\text{sourceKey} + \text{":"} + \text{rawHandle}, \text{PSEUDONYM\_SALT})[0..8]$$
Cross-platform identity correlation is prohibited architecturally and operationally.

---

## 4. Access Model: Read-Only Public Deployment vs. Local Researcher Admin

> **Phase 3B Simplification (Point 4):** Rather than building a fragile custom multi-role login/auth stack under a 12-day deadline, the public Vercel deployment operates strictly as a **Read-Only Public Intelligence Showcase (`READ_ONLY_PUBLIC_MODE=true`)**. All researcher curation, ingestion, and verification workflows execute **locally** on the researcher's workstation (or behind explicit server-side local admin guards), with zero public write endpoints exposed.

### 4.1 Guard Separation (Deployment Boundary vs. Zod Shape Validation)
1. **Deployment Mode & Local Admin Guard:** Server route handlers check `process.env.READ_ONLY_PUBLIC_MODE` and host binding (`IS_LOCAL_ADMIN`) BEFORE touching DB mutations or restricted queries. Never trust client-supplied headers or JSON body roles.
2. **Input Validation (Zod):** Executed solely to verify field types and enums. **Zod validation never grants administrative access or bypasses read-only mode.**

### 4.2 Public Read-Only Deployment Access Matrix

| Resource / Endpoint | Public Read-Only Deployment (`READ_ONLY_PUBLIC_MODE=true`) | Local Researcher Environment |
| :--- | :---: | :---: |
| Validated Themes, Insights & Opportunities (`VALIDATED_RESEARCH`) | **ALLOWED (Read-Only `GET`)** | **ALLOWED** |
| Verified Public Records (`VERIFIED_PUBLIC`, PII-scrubbed) | **ALLOWED (Read-Only `GET`)** | **ALLOWED** |
| Published Interview (`DISCOVERY_INTERVIEW`) & MVP Test (`MVP_USABILITY_TEST`) Summaries | **ALLOWED (Anonymized Read-Only)** | **ALLOWED (Full Sanitized Notes)** |
| Copilot Query (`VALIDATED_RESEARCH` corpus only, rate-limited, no DB write) | **ALLOWED** | **ALLOWED** |
| Unverified Public Candidates (`UNVERIFIED_PUBLIC_CANDIDATE`) | **DENIED (`HTTP 403` / Omitted)** | **ALLOWED** |
| Exploratory Candidate Themes (`EXPLORATORY_DISCOVERY`) | **DENIED from Default Demo** | **ALLOWED** |
| Raw `AIInteractionLog` Prompts / Internal Errors | **DENIED (`HTTP 403`)** | **ALLOWED** |
| Synthetic Test Fixtures (`SYNTHETIC_TEST_FIXTURE`) | **DENIED from Empirical Views** | **ALLOWED** *(Isolated QA Suite)* |
| All Mutations (`POST`/`PATCH`/`DELETE` records, verify, review, theme transitions, eval runs) | **DISABLED / `HTTP 403`** | **ALLOWED (Local Only)** |

---

## 5. Workspace Isolation, Secrets & Ethical Boundaries

1. **Workspace & Database Isolation (`IMPLEMENTED_AND_VERIFIED` in `src/lib/db.ts`):**
   - `assertPathWithinWorkspace` prevents escaping `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine` and explicitly rejects parent `prisma/dev.db` access.
   - Remote PostgreSQL connections in dev require explicit `ALLOW_REMOTE_DATABASE='true'` and `ALLOW_PRODUCTION_DB_IN_DEV='true'` (or dedicated Supabase dev/branch URL).
2. **Secret Protection:** `GEMINI_API_KEY`, `DATABASE_URL`, and `PSEUDONYM_SALT` remain server-side environment variables (zero `NEXT_PUBLIC_` leakage).
3. **Ethical Public Sourcing:** Zero scraping of authenticated accounts, zero bypassing of paywalls/CAPTCHAs/Cloudflare challenges (`FAILED_BOT_CHALLENGE` recorded honestly), and respect for platform rate limits.
4. **No Public Auth Surface Required:** Because public Vercel deployment disables all DB mutations and serves sanitized, verified read-only research artifacts, multi-role OAuth/auth complexity is safely deferred beyond December 13 without risking unauthorized writes.
