# Architectural & Product Decisions

1. **PostgreSQL Only (Supabase `ainhpxoqbpjwtbizscek`):** SQLite is not used. `src/lib/db.ts` enforces exact project ref matching on both `DATABASE_URL` and `DIRECT_URL` and rejects the parent Jayshu devotional DB or broad bypasses.
2. **19-Model MVP Core:** 12 secondary entities from Phase 3A conceptual modeling remain deferred until MVP is validated.
3. **Provenance-First Ingestion:** Duplicate texts are never silently dropped; `SourceRecord` deduplicates normalized content via `contentHash` while `SourceOccurrence` preserves every distinct URL/source occurrence.
4. **Hybrid Classification with Honest Fallback:** If `GEMINI_API_KEY` is absent or fails, `deterministicClassify` runs and explicitly records `classificationSource: "DETERMINISTIC_FALLBACK"`, `confidenceScore: null`, `uncertaintyFlag: "FALLBACK_DEGRADED"`, and `reviewStatus: "REQUIRES_HUMAN_REVIEW"`. No paid fallback model is used.
5. **Read-Only Public Showcase (`READ_ONLY_PUBLIC_MODE=true`):** Public deployments block all mutating API routes (`POST`/`PATCH`) with HTTP 403 while serving `GET` views.
6. **Bounded PII Redaction:** `sanitizePii` redacts emails, Indian phone numbers, and long numeric IDs without corrupting domain terms like `kitchen floor` or `block`.
