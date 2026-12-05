# Research Decision Log — Phase 4

## Decision 1: Honest Provenance Classification of `search_web` Discoveries
- **Date:** 2026-12-02
- **Decision:** Classify all 20 sources discovered via `search_web` as `UNVERIFIED_PUBLIC_CANDIDATE` (`verificationStatus: UNVERIFIED_CANDIDATE`) rather than `VERIFIED_PUBLIC`.
- **Rationale:** `search_web` returns grounding redirect URLs (`vertexaisearch.cloud.google.com/grounding-api-redirect/...`) and search-level summaries rather than direct, researcher-inspected full-page verbatim excerpts. Per Phase 4 Rule #3 & Part 2, a source cannot be marked `VERIFIED_PUBLIC` merely because a search result exists.

## Decision 2: Defer MVP Selection Until Primary Evidence & URL Verification Complete
- **Date:** 2026-12-02
- **Decision:** **Do NOT select an MVP yet.** Keep 3 competing problem hypotheses open until (a) candidate public URLs are resolved and verbatim excerpts are verified, and (b) 5–6 genuine customer discovery interviews are completed.
- **Rationale:** Current evidence consists only of unverified public search summaries (biased toward vocal complainants/promoters) and 0 primary interviews. Selecting an MVP now would violate evidence-first discovery rules.

## Decision 4: Phase 4B URL Resolution & Strict Exclusion of Soft-404s / Duplicates
- **Date:** 2026-12-02
- **Decision:** Exclude 6 of the original 20 candidates (`UC-PUB-008` and `UC-PUB-011` as exact duplicates; `CTX-PUB-001`, `UC-MKT-001`, and `UC-MKT-002` as soft-404s; `CTX-PUB-004` as timeout). Keep 12 UC customer discussions in `UNVERIFIED_PUBLIC_CANDIDATE` until inspected in a browser (`HTTP 403` to CLI `curl`), and classify `CTX-PUB-002`/`CTX-PUB-003` strictly as contextual industry vendor blogs.
- **Rationale:** Opening pages directly prevented false verification of 3 dead links and 2 duplicate URLs. Zero unverified candidates were imported into PostgreSQL.

## Decision 3: Three Competing Problem Hypotheses (Unvalidated — For Testing)
1. **Hypothesis A (Personnel Continuity & Trust Reset):** For core-category UC customers, when a subsequent household need arises within 90 days, they struggle to trust that a repeat booking will match or exceed their prior positive experience because UC's gig-assignment algorithm resets technician continuity (unlike a saved local vendor), leading them to default to local contacts for non-trivial tasks.
2. **Hypothesis B (Post-Service Pricing & Scope Predictability):** For appliance/cleaning UC customers, when evaluating UC for a follow-up need within 90 days, they hesitate to rebook because unexpected on-site add-ons/diagnostics (e.g., AC gas refill, chemical upsells) and chatbot-gated warranty recourse erode price predictability compared to transparent fixed-scope expectations.
3. **Hypothesis C (Multi-Category Household Coordination & Context):** For busy urban households, when a different-category need arises within 90 days of a satisfactory anchor booking, they default to ad-hoc local/WhatsApp coordination because UC treats each booking as an isolated SKU transaction without customer-controlled household service context or scope continuity.
