# Phase 3A — Security & Privacy Specification

**Urban Company Consumer Growth AI Discovery Engine**  
**Document Version:** 1.0.0  
**Phase:** 3A (Technical Architecture & Specification)  
**Regulatory Alignment:** Digital Personal Data Protection Act (DPDPA 2023) & Responsible AI Ethics

---

## 1. Executive Summary & Privacy Philosophy

The Urban Company Consumer Growth AI Discovery Engine operates on customer experience feedback to optimize repeat booking rates. Handling real-world feedback presents substantial privacy risks: customer reviews often inadvertently contain names, apartment details, mobile numbers, order numbers, or service partner identities.

### Core Principles
1. **Privacy-by-Design & Zero-PII Ingestion:** Personally Identifiable Information (PII) is intercepted and scrubbed at the ingestion boundary before persistence or LLM processing.
2. **Deterministic Pseudonymization:** Real usernames and profile handles are converted to source-scoped pseudonyms via salted HMAC-SHA256, preserving conversational context without storing personal identifiers.
3. **Workspace Isolation:** Application databases, configuration files, and secrets are strictly segregated from other workspace applications.
4. **Ethical Public Sourcing:** Zero unauthorized scraping behind login screens, respect for rate limits and `robots.txt`, and strict compliance with the Indian DPDPA (2023).

---

## 2. PII Redaction Rules & Transformation Patterns

Before any raw record is written to disk or sent to an LLM, it passes through the deterministic Privacy Sanitization Engine.

```mermaid
flowchart LR
    RawInput["Raw Feedback String\n'Hi I am Priya, flat 402 Palm Springs. Call 9876543210'"] --> Sanitizer["Privacy Sanitization Engine (Regex + Dictionary)"]
    Sanitizer --> ScrubbedOutput["Sanitized Content\n'Hi I am [NAME_REDACTED], flat [ADDRESS_REDACTED]. Call [PHONE_REDACTED]'"]
```

### Detailed Redaction Specifications

| PII Entity | Detection Regex / Pattern | Replacement Token | Rationale & Examples |
| :--- | :--- | :--- | :--- |
| **Phone Numbers (Indian Formats)** | `(?:\+91[\-\s]?)?[6-9]\d{9}\b` or `\b0[6-9]\d{9}\b` or `\b[6-9]\d{4}[\-\s]\d{5}\b` | `[PHONE_REDACTED]` | Matches 10-digit Indian mobile numbers with optional `+91`, `0`, hyphens, or spaces. |
| **Email Addresses** | `[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}` | `[EMAIL_REDACTED]` | Standard RFC 5322 pattern scrubbed unconditionally. |
| **Residential Addresses** | `(?i)\b(?:flat|apt|apartment|tower|villa|house|plot|block|phase|sector|pocket|floor|residency|heights|enclave|society|colony)\b[\s\d\w\-\,\.\/]+` | `[ADDRESS_REDACTED]` | Prevents geolocation of customers down to specific housing societies or flat numbers. |
| **Order / Booking IDs** | `(?i)\b(?:UC|ORD|BKG|BK|TXN|INV)[\-\s]?[A-Z0-9]{6,12}\b` | `[ORDER_ID_REDACTED]` | Protects internal Urban Company transaction identifiers. |
| **Customer Names** | NER pipeline + salutation heuristics (`(?i)\b(?:my name is|i am|this is|contact)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b`) | `[NAME_REDACTED]` | Scrubs direct self-identification in feedback text. |
| **Service Partner Names** | Heuristic matching against technician attribution phrases (`(?i)\b(?:partner|technician|beautician|cleaner|plumber|electrician|pro)\s+([A-Z][a-z]+)\b`) | `[PARTNER_NAME_REDACTED]` | Protects frontline gig workers from targeted harassment. |

---

## 3. Cryptographic Pseudonymization

To analyze customer cohort trajectories without storing public platform usernames (e.g., Twitter handles or Play Store names):
1. The raw username is combined with a high-entropy workspace secret salt (`PSEUDONYM_SALT`).
2. A keyed HMAC-SHA256 digest is generated.
3. The first 8 hex characters are formatted as an opaque pseudonym:
   $$\text{authorPseudonym} = \text{"User\_"} + \text{HMAC-SHA256}(\text{rawHandle}, \text{PSEUDONYM\_SALT})[0..8]$$
4. The raw handle is immediately discarded from memory. The engine never persists plaintext usernames.

---

## 4. Role-Based Access Control (RBAC)

The Discovery Engine defines three explicit user roles to ensure appropriate data governance:

```mermaid
graph TD
    subgraph Roles["Role Hierarchy"]
        Admin["SYSTEM_ADMIN\n(Full Control, Config, Purge)"]
        Reviewer["RESEARCHER_REVIEWER\n(Review, Promote, Edit Themes, Audit)"]
        Public["PUBLIC_DEMO\n(Read-Only Validated Artifacts, Interactive Copilot)"]
    end

    Admin --> Reviewer
    Reviewer --> Public
```

### RBAC Permission Matrix

| Operation / Endpoint | `PUBLIC_DEMO` | `RESEARCHER_REVIEWER` | `SYSTEM_ADMIN` |
| :--- | :---: | :---: | :---: |
| View Validated Themes & Insights | **ALLOWED** | **ALLOWED** | **ALLOWED** |
| Query AI Discovery Copilot | **ALLOWED** (Rate Limited) | **ALLOWED** | **ALLOWED** |
| View Raw Source Records (Tier 1 & 5) | **ALLOWED** (Redacted) | **ALLOWED** (Redacted) | **ALLOWED** (Redacted) |
| View Unverified Candidates (Tier 2) | DENIED | **ALLOWED** | **ALLOWED** |
| Promote / Demote Records (Tier 2 $\rightarrow$ Tier 1) | DENIED | **ALLOWED** | **ALLOWED** |
| Edit, Split, Merge, or Archive Themes | DENIED | **ALLOWED** | **ALLOWED** |
| Trigger Evaluation Run / Benchmark Test | DENIED | **ALLOWED** | **ALLOWED** |
| Modify System Configuration & Prompts | DENIED | DENIED | **ALLOWED** |
| Purge Synthetic Fixtures / Trigger Migrations| DENIED | DENIED | **ALLOWED** |

---

## 5. Security & Isolation Controls

### 5.1 Workspace & Database Isolation
Inheriting the architectural remediation proven in `tests/unit/database_isolation.test.ts`:
- Database path resolution in `src/lib/db.ts` rejects any path traversing outside `/Users/harikesh/Downloads/grad 1/urban-company-discovery-engine`.
- Strict prohibition against opening, reading, or mutating the parent devotional SQLite database (`prisma/dev.db` in parent root).
- Zero shared database connection pools or cross-project foreign keys.

### 5.2 API Security & Sanitization
- All client inputs to Next.js API routes (`/api/*`) are sanitized using Zod schemas.
- Anti-CSRF protection enforced on all state-modifying mutation endpoints.
- Environment variables containing API keys (e.g., `GEMINI_API_KEY`) are kept server-side only and never prefixed with `NEXT_PUBLIC_`.

### 5.3 Immutable Audit Logging
Every state mutation is recorded in `AuditEvent`:
- Event types: `INGEST_RECORD`, `VERIFY_RECORD`, `REDACT_PII`, `PROMOTE_THEME`, `SPLIT_THEME`, `MERGE_THEME`, `EVAL_RUN_COMPLETED`.
- Captures: `actorUserId`, `entityType`, `entityId`, `priorState`, `newState`, and timestamp.
- Audit records are append-only; update and delete operations are prohibited on `AuditEvent`.

---

## 6. Regulatory & Ethical Compliance (DPDPA 2023)

The architecture is explicitly designed to comply with India's **Digital Personal Data Protection Act (DPDPA 2023)**:

1. **Non-Personal Data Focus:** By sanitizing public text and discarding usernames, the engine operates almost entirely on non-personal, anonymized behavioral data.
2. **First-Party Research Consent:** Any primary user interviews (Tier 5) ingested into the engine require an auditable consent flag (`consentRecorded: true`) referencing signed participant release forms.
3. **Right to Erasure (Tombstone Protocol):** If an individual requests removal of a public review citing personal context, the system provides a tombstone mechanism:
   - The record content is purged (`cleanedContent = '[PURGED_PER_DATA_REQUEST]'`).
   - The hash is retained in a suppression table to prevent re-ingestion.
   - Any dependent evidence spans are detached.
4. **Ethical Public Sourcing:**
   - No bypass of authentication, paywalls, or login screens.
   - Respect for web standard headers and robots rules.
   - Zero scraping of password-protected customer account portals.
