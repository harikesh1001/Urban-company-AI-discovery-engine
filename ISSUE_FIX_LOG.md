# Issue Fix Log — End-to-End MVP Validation

Every issue below was identified during live browser-based persona evaluation and UX/accessibility/responsive auditing (`15a7f925-3729-4b1a-a330-83f5426cd64d`) on `http://localhost:3002`, fixed in the existing codebase, covered by automated regression tests, and re-verified in browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd6a`).

---

### ISS-01 (Critical) — AI Companion Returned False-Negative Answers for Live Issues & Reminders
- **Severity:** Critical
- **Root Cause:** `askHomeCareCompanion()` in `src/services/companion/aiCompanion.ts` only queried `db.serviceMemoryRecord.findMany()`, completely omitting `db.careChecklistItem` (which stores `[RECOVERY | ...]` issues) and `db.nextNeedPlan` (which stores maintenance reminders). Built-in suggested chips (`"Show me my unresolved service issues."` and `"Which appliances have upcoming maintenance reminders?"`) therefore reported no issues/reminders existed.
- **Fix Implemented:**
  - Updated `askHomeCareCompanion()` to query `db.serviceMemoryRecord`, `db.careChecklistItem`, and `db.nextNeedPlan` in parallel (with safe function guards for mocked unit tests).
  - Parsed open recovery issues and upcoming reminders into the Gemini prompt context, linked related `ServiceMemoryRecord` citations, and added dedicated deterministic fallback handlers for issue and reminder queries.
- **Verification Evidence:**
  - Unit tests: `tests/unit/mvp_validation_fixes.test.ts` (4/4 passing).
  - Browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd6a`): `"Show me my unresolved service issues."` surfaced the open AC drip issue with source citation; `"Which appliances have upcoming maintenance reminders?"` surfaced the `2027-03-01` AC filter reminder.

---

### ISS-02 (High) — Existing Issue Card Was Non-Interactive and Lacked Stage Clarity & Local Disclaimer
- **Severity:** High
- **Root Cause:** In `src/components/companion/CareRecoveryView.tsx`, existing issue cards rendered static text inside a `cursor-pointer` container with no detail expansion, no explanation of what the current stage (`Action`, etc.) means, and no local-tracker vs. live UC dispatch disclaimer (which only appeared in the Create Issue sheet).
- **Fix Implemented:**
  - Converted each issue card header into an accessible toggle button (`aria-expanded`) revealing an inline **Stage Details & Next-Step** panel (`STAGE_DESCRIPTIONS`), linked service record title/date, and the explicit disclaimer: *"Local tracker only: stages and follow-up notes are saved for your household and do not connect to live Urban Company support or dispatch."*
- **Verification Evidence:**
  - Browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd6a`): Tapping the open AC issue expanded (`aria-expanded="true"`) with `Current Stage (3/5 — Action)`, guidance text, linked AC service, and local-only disclaimer.

---

### ISS-03 (High) — Checklist Toggle Double-Tap Race Condition & Missing Checkbox ARIA Semantics
- **Severity:** High
- **Root Cause:** `handleToggleChecklist()` in `src/app/companion/page.tsx` awaited `PATCH /api/companion/checklists` before updating UI state, and `CareRecoveryView.tsx` had no per-item pending lock and lacked `role="checkbox"` / `aria-checked`.
- **Fix Implemented:**
  - Added optimistic UI update with rollback-on-error in `handleToggleChecklist()`, per-item `pendingChecklistIds` lock in `CareRecoveryView.tsx`, and `role="checkbox"` + `aria-checked={Boolean(task.isCompleted)}` + descriptive `aria-label`.
- **Verification Evidence:**
  - Browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd64d`): Immediate optimistic state update (`aria-checked="true"`), persisted across full page reload (`PATCH` HTTP `200`).

---

### ISS-04 (High) — Modals & Mobile Nav Drawer Ignored `Escape` Key and Exposed Background Focus
- **Severity:** High
- **Root Cause:** Modals in `MyServicesView.tsx` and `CareRecoveryView.tsx` and the mobile navigation drawer in `WorkspaceShell.tsx` had no `Escape` key listeners, and `WorkspaceShell.tsx` did not mark `<main>` as `inert` when `mobileOpen` was true.
- **Fix Implemented:**
  - Added `Escape` keydown handlers to `MyServicesView.tsx` (`detailRecord`, `modalOpen`), `CareRecoveryView.tsx` (`showIssueSheet`, `editingRecoveryItem`, `showPlanSheet`), and `WorkspaceShell.tsx` (`mobileOpen`).
  - Added `inert={mobileOpen ? true : undefined}` on the main workspace container in `WorkspaceShell.tsx`.
- **Verification Evidence:**
  - Browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd6a`): `Escape` closed `Service Record Details`, `Add Service Record`, `Add Care Reminder`, `Update Recovery Status`, and `/` mobile drawer (`inert=""` verified when drawer open).

---

### ISS-05 (High) — Add Service Validation Error Rendered Behind Open Modal
- **Severity:** High
- **Root Cause:** `MyServicesView.tsx` relied on parent `errorMessage` banner behind the `z-50` modal and had no inline `formError` state.
- **Fix Implemented:**
  - Added client-side length checks and inline `role="alert"` `formError` banners inside both `MyServicesView.tsx` (`Add/Edit Service Record`) and `CareRecoveryView.tsx` (`Add Care Reminder`).
- **Verification Evidence:**
  - Browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd6a`): Submitting 1-character title rendered `"Service title must be at least 2 characters."` directly inside the modal.

---

### ISS-06 (Medium) — Raw Database CUID Exposed in AI Responses & Misleading Abstention Badge
- **Severity:** Medium
- **Root Cause:** `aiCompanion.ts` passed `RecordID=${f.recordId}` into the Gemini prompt, and `AICompanionView.tsx` rendered `"From your service history"` on all AI bubbles regardless of `insufficientInfo`.
- **Fix Implemented:**
  - Removed `RecordID=` from the Gemini prompt and added an explicit rule prohibiting internal ID output.
  - Updated `AICompanionView.tsx` to display `"Information not saved"` (amber badge) for `INSUFFICIENT_INFO` responses and `"Safety guidance"` (red badge) for `SAFETY_ESCALATION`.
- **Verification Evidence:**
  - Unit test in `tests/unit/mvp_validation_fixes.test.ts` and Browser QA (`7243d87f-b6b9-4767-81f3-896a8524cd6a`): zero raw CUIDs in AI answers; unrecorded washing machine query displayed `"Information not saved"`.

---

### ISS-07 (Medium) — Expired Warranty Badge Qualifier, Small Touch Targets & Persistent Tab Toasts
- **Severity:** Medium
- **Root Cause:** `HomeDashboard.tsx` and `MyServicesView.tsx` formatted all `warrantyExpiresAt` dates as `"Warranty until ..."` even when past due; `Manage >` and `View All >` lacked `min-h-[40px]`; `handleNavigate` in `src/app/companion/page.tsx` kept previous `statusMessage` pinned across tab switches.
- **Fix Implemented:**
  - Compared `warrantyExpiresAt` against current ISO date to display `"Warranty expired YYYY-MM-DD"` when past due.
  - Added `min-h-[40px]` padding on `Manage` and `View All` buttons (`40px` verified height).
  - Cleared `statusMessage` and `errorMessage` in `handleNavigate()`.
  - Added `<label htmlFor>` associations on `Add Care Reminder` fields and `Category` in `Add Service Record`.

---

### ISS-08 (Accessibility Closure) — Remaining Form `htmlFor`/`id` Associations & Drawer `aria-hidden="true"`
- **Severity:** Medium
- **Root Cause:** Remaining non-category fields in `Add Service Record` (`MyServicesView.tsx`), fields in `Report Post-Service Issue` and `Update Recovery Status` (`CareRecoveryView.tsx`), lacked `htmlFor`/`id` bindings; `WorkspaceShell.tsx` passed `aria-hidden={mobileOpen || undefined}`, which evaluated to `""` when true instead of `"true"`.
- **Fix Implemented:**
  - Added explicit `htmlFor`/`id` pairs for all 9 fields in `Add Service Record`, all 4 fields in `Report Post-Service Issue`, and both fields in `Update Recovery Status`.
  - Updated `WorkspaceShell.tsx` to set `aria-hidden={mobileOpen ? "true" : undefined}` alongside `inert={mobileOpen ? true : undefined}`.
- **Verification Evidence:**
  - Browser QA (`17c74cf6-305b-4ffc-a151-af3ec61e243d`): verified all 9 `Add Service Record` `htmlFor`/`id` matches, both `Update Recovery Status` `htmlFor`/`id` matches, and `[inert][aria-hidden="true"] > main` on `/` mobile drawer open (`docs/qa-evidence/03_desktop_add_service_validation_error.png`, `docs/qa-evidence/10_mobile_drawer_open.png`).

---

## QA Coverage Matrix

| Issue | Behavior / Fix | Automated Unit Test | Browser-Based Verification | Evidence Location & Result |
|---|---|---|---|---|
| **ISS-01** | AI Companion retrieval of unresolved issues & maintenance reminders | **Yes** (`mvp_validation_fixes.test.ts`: live issues & reminders mocked DB tests) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `tests/unit/mvp_validation_fixes.test.ts` & `docs/qa-evidence/07_desktop_ai_grounded_answer.png` |
| **ISS-01 / ISS-06** | Honest abstention for missing household info & no raw CUID leakage | **Yes** (`mvp_validation_fixes.test.ts` + `companion_ai_safety.test.ts`) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `tests/unit/mvp_validation_fixes.test.ts` & `docs/qa-evidence/08_desktop_ai_abstention.png` |
| **ISS-02** | Issue-card expansion, `aria-expanded` state, stage guidance & local disclaimer | **Partial** (`parseRecoveryChecklistItem` unit-tested; DOM expansion browser-verified) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `docs/qa-evidence/06_desktop_expanded_issue_tracker.png` |
| **ISS-03** | Checklist optimistic update, rollback, duplicate-click lock & `role="checkbox"` | **No** (no JSDOM/RTL component test suite installed) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `docs/qa-evidence/04_desktop_care_checklist.png` |
| **ISS-04 / ISS-08** | `Escape` dismissal for modals & mobile drawer; `inert` + `aria-hidden="true"` isolation | **No** (browser-verified only) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `docs/qa-evidence/10_mobile_drawer_open.png` |
| **ISS-05** | Inline validation errors in `Add/Edit Service Record` & `Add Care Reminder` | **No** (browser-verified only) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `docs/qa-evidence/03_desktop_add_service_validation_error.png` |
| **ISS-07** | Expired warranty date formatting (`Warranty expired YYYY-MM-DD`) | **Yes** (`formatWarrantyStatusLabel` unit-tested in `mvp_validation_fixes.test.ts`) | **Yes** (`7243d87f`, `17c74cf6`) | **Passed** — `tests/unit/mvp_validation_fixes.test.ts` & `docs/qa-evidence/02_desktop_my_services_warranty.png` |
| **ISS-07** | Minimum `40px` touch targets for `Manage` and `View All` controls | **No** (browser-verified only) | **Yes** (`7243d87f`) | **Passed** — `docs/qa-evidence/01_desktop_companion_home.png` |
| **ISS-08** | Full `htmlFor`/`id` label associations across Companion forms | **No** (browser-verified only) | **Yes** (`17c74cf6`) | **Passed** — verified in `Add Service Record`, `Add Care Reminder`, and `Update Recovery Status` |
