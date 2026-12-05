# Phase 0 — Classification & Human Review Audit

**Date:** 2026-12-05  
**Scope:** Trace `SourceRecord → AIClassification → EvidenceSpan → HumanReview`.

---

## 1. Root Cause of the Previous "Zero Records in Review Queue" Bug (`VERIFIED`)

During the pre-redesign audit, the overview showed **153** `AIClassification` rows while the Human Review screen showed **0** pending, approved, corrected, and rejected items. Tracing the actual PostgreSQL rows and API/UI code revealed **three compounding bugs**:

1. **Status String Mismatch (`VERIFIED`):**
   - Database rows in `AIClassification.reviewStatus` are **`PENDING_REVIEW` (152 rows)** and **`REQUIRES_HUMAN_REVIEW` (1 row)** = **153** unreviewed records (`HumanReview` = **0** rows).
   - `submitHumanReview()` in `src/services/research.ts` writes `APPROVED_AS_IS`, `REVISED_WITH_CORRECTIONS`, `REJECTED_OVERREACH`, or `FLAGGED_UNCERTAIN`.
   - The previous UI queried `reviewStatus=UNREVIEWED` / `HUMAN_APPROVED` / `HUMAN_CORRECTED` / `HUMAN_REJECTED`, which matched **0 rows**.
2. **Wrong Payload Key on Review Submission (`VERIFIED`):**
   - `POST /api/classifications/[id]/review` validates `{ reviewerName, decision, notes }`, whereas the previous UI posted `{ reviewStatus }` and failed validation.
3. **Top-50 `SourceRecord` Slice Cutoff (`VERIFIED`):**
   - The original `page.tsx` only fetched `GET /api/records?limit=50` (newest 50 `SourceRecord`s), excluding most of the 153 classified records from earlier collection runs.
4. **Resolution Status (`VERIFIED`):** All 3 bugs were diagnosed and fixed in the Phase 13 UX/API stabilization (`ClassificationReviewSection.tsx` + `GET /api/records?hasClassification=true&reviewStatus=PENDING` + `/api/classifications/bulk-review`). However, **0 `HumanReview` rows** exist in Supabase because no human adjudication session has been run in admin mode yet (`READ_ONLY_PUBLIC_MODE=true` blocks public mutations).

---

## 2. Multi-Label Experience Signals Check (`VERIFIED`)

- **Question:** Can multiple experience signals be extracted from one customer `SourceRecord` without inflating unique record counts?
- **Verified Finding:** **Yes.** Across the **153** `AIClassification` rows (representing **153** unique `SourceRecord`s):
  - Total `aspectTagsJson` signals = **263**
  - Records with 2+ signals = **65** (42.5% of classified records)
  - Each `aspectTagsJson` element carries `{ journeyStage, aspectSentiment, serviceCategory, frictionCategory }`, while `SourceRecord` count remains strictly `1` per unique customer record. (`VERIFIED`)

---

## 3. Classification Coverage Gap (`VERIFIED`)

- Eligible active `SourceRecord`s: **4,572**
- AI-classified `SourceRecord`s: **153** (**3.35%** of eligible corpus)
- Unclassified eligible `SourceRecord`s: **4,419** (**96.65%**)
- `EvidenceSpan`s: **383** (anchored to character offsets on `SourceRecord.sanitizedContent`)
- `GoldenSetRecord`s: **0** (independent human-annotated benchmark not yet populated). (`VERIFIED`)
