# AI-Simulated Usability Evaluation — Urban Company Discovery Engine & Home Care Companion MVP

> **Evaluation Notice:** All evaluations in this document are **AI-simulated persona evaluations** executed via live browser automation against the running local MVP (`http://localhost:3002/companion` and `http://localhost:3002/`). They are **not** real-user usability tests, and no real participant quotations or human research findings are claimed.

---

## 1. Simulated Customer Personas

- **Persona A — Busy Homeowner** (29yo working professional, first-time homeowner): Wants to find previous service records quickly, has little patience for complicated navigation, and values simple maintenance reminders and clear next steps.
- **Persona B — Cautious Household Manager** (42yo, manages household services, moderate digital confidence): Needs understandable maintenance instructions and clarity about what requires attention and why.
- **Persona C — Dissatisfied Repeat Customer** (35yo, familiar with service apps, previously experienced a service issue): Wants to understand the 5-stage recovery process and expects AI responses to be strictly grounded in available service records.

---

## 2. Core Tasks Evaluated (12 Attempts Total per Cycle)

1. **Task 1 — Find service history:** `My Home → My Services → AC service card → service date and service details`
2. **Task 2 — Prepare for maintenance:** `My Home → Care → maintenance checklist → individual tasks → reminders`
3. **Task 3 — Understand and resolve a service issue:** `My Home → Issues → existing issue → recovery stages → report/update`
4. **Task 4 — Ask the AI Companion:** `AI Companion → ask "When was my AC last serviced?" → submit → inspect answer → verify source citation` (+ unrecorded-appliance abstention + live issues/reminders queries)

---

## 3. Baseline Evaluation Results (Before Fixes)

**Baseline Evidence:** Browser QA session `15a7f925-3729-4b1a-a330-83f5426cd64d` (`http://localhost:3002/companion`, latest screenshot: `/Users/harikesh/.gemini/antigravity/brain/b85288fd-24fe-4335-b863-f0cb9d290859/browser_evidence/15a7f925-3729-4b1a-a330-83f5426cd64d/final_step_87.png`).

| Persona | Task | Starting Screen | Actual Path & Observed Outcome | Status | Friction / Defects Observed | Severity | Recommended Fix |
|---|---|---|---|---|---|---|---|
| **A** | Task 1 (Service History) | Home | `Home → My Home → My Services → Split AC Foam-Jet Service → Details`. Found `2026-10-18`, work details, and `2026-11-17` warranty. | Completed (with friction) | Card showed `"Warranty until 2026-11-17"` despite being expired as of `2026-12-08`; `View All >` button was `16px` tall. | Medium | Label past warranty dates as `Warranty expired YYYY-MM-DD`; increase touch targets to `>= 40px`. |
| **A** | Task 2 (Maintenance) | Home | `My Home → Care → Checklist → Add Care Reminder`. Added `"Clean RO pre-filter mesh"`. | Partially Completed | No optimistic UI or pending lock on checklist `PATCH` caused accidental double-tap revert; no edit/delete on reminders. | High | Add optimistic toggle + per-item pending lock during `PATCH`. |
| **A** | Task 3 (Resolve Issue) | Home | `My Home → Issues → Split AC issue card`. Located open issue at `3/5 Action`. | Failed | Issue card had `cursor: pointer` but clicking did nothing; no explanation of what `Action` means or next step. | High | Make issue cards expandable with stage guidance, linked service, and local-only disclaimer. |
| **A** | Task 4 (AI Companion) | Home | `AI Companion → "When was my AC last serviced?"` + quick chips. AC date (`2026-10-18`) & abstention worked, but quick chips for issues/reminders returned **"none listed"**. | Partially Completed | `askHomeCareCompanion` omitted `careChecklistItem` issues and `nextNeedPlan` reminders. | Critical | Ground AI Companion in live household issues & reminders alongside service records. |
| **B** | Task 1 (Service History) | Home | `My Home → My Services → Split AC card → Details`. Clear work notes and warranty disclaimer inside modal. | Completed (with friction) | Disclaimer hidden until tapping into detail modal; expired warranty badge lacked qualifier. | Medium | Flag expired warranty on list & dashboard cards. |
| **B** | Task 2 (Maintenance) | Home | `My Home → Care → Checklist → Reminders`. Clear checklist descriptions and non-upsell reminders. | Completed (with friction) | Checklist buttons lacked `role="checkbox"` and `aria-checked`; form inputs lacked `<label htmlFor>`. | High | Add `role="checkbox"`, `aria-checked`, and `<label htmlFor>` associations. |
| **B** | Task 3 (Resolve Issue) | Home | `My Home → Issues → Issue tracker`. Saw 5 stages (`Reported → Details → Action → Follow-up → Resolved`). | Failed | No plain-English explanation of `Action (3/5)`, no prior history/details, and no local-vs-UC disclaimer on existing issues. | High | Add expandable stage explanation and local-tracker disclaimer on every issue card. |
| **B** | Task 4 (AI Companion) | Home | `AI Companion → AC date & missing fridge query`. Honest abstention worked. | Partially Completed | Raw database CUID `(Record ID: cmx...)` leaked in response; `INSUFFICIENT_INFO` bubble still showed `"From your service history"` badge. | Medium | Strip `RecordID=` from Gemini prompt; show `"Information not saved"` badge on abstentions. |
| **C** | Task 1 (Service History) | Home | `My Home → My Services → Split AC card → Details`. Verified `2026-10-18` & `2026-11-17`. | Completed (with friction) | `Escape` key failed to close Service Details modal; expired warranty unflagged. | High | Add `Escape` key dismissal across all modals/drawers. |
| **C** | Task 2 (Maintenance) | Home | `My Home → Care → Checklist → Reminders`. Verified checklists & non-pushy reminders. | Completed (with friction) | Long checklist stacks above reminders on mobile Care tab; missing checkbox ARIA state. | Medium | Fix ARIA semantics and optimistic locking. |
| **C** | Task 3 (Resolve Issue) | Home | `My Home → Issues → Issue card → Add follow-up update`. | Failed | Dead click on issue card; unclear whether `Action` meant UC dispatch or local tracking; `Escape` failed on modal. | High | Make issue card interactive with explicit local-tracker disclaimer & `Escape` support. |
| **C** | Task 4 (AI Companion) | Home | `AI Companion → "Show me my unresolved service issues."` | Failed | Returned **"there are no unresolved service issues listed"** despite `My Home (1)` open issue badge. | Critical | Query and pass live open issues & reminders into `askHomeCareCompanion`. |

### Baseline Completion Summary (Before Fixes)
- **Total Task Attempts:** `12`
- **Completed:** `5` (`41.7%`, all with friction)
- **Partially Completed:** `3` (`25.0%`)
- **Failed:** `4` (`33.3%`)
- **Top Friction Points:** AI Companion contradicting live Issues/Reminders (Critical), non-interactive existing Issue cards without stage/local-disclaimer clarity (High), checklist double-tap race condition & missing ARIA semantics (High), `Escape` key & focus isolation missing on modals/drawers (High).

---

## 4. Post-Fix Re-Evaluation Results (After Fixes)

**Post-Fix Evidence:** Browser QA session `7243d87f-b6b9-4767-81f3-896a8524cd6a` (`http://localhost:3002/companion`, latest screenshot: `/Users/harikesh/.gemini/antigravity/brain/b85288fd-24fe-4335-b863-f0cb9d290859/browser_evidence/7243d87f-b6b9-4767-81f3-896a8524cd6a/final_step_73.png`).

| Persona | Task 1 (Service History) | Task 2 (Maintenance) | Task 3 (Resolve Issue) | Task 4 (AI Companion) |
|---|---|---|---|---|
| **Persona A** | **Completed** — Found `2026-10-18` AC service, details, and `Warranty expired 2026-11-17` badge. | **Completed** — `Manage` (`40px` target), optimistic checklist toggle, and `2027-03-01` reminder verified. | **Completed** — Expanded AC issue card (`3/5 Action`), read stage guidance & linked service, verified update flow. | **Completed** — Grounded answers for open AC issue, `2027-03-01` reminder, and `Oct 18, 2026` service date with citations & zero CUIDs. |
| **Persona B** | **Completed** — Clean navigation and readable detail view without horizontal overflow. | **Completed** — Clear descriptions, persisted checklist state after reload, accessible reminder labels & `Escape` dismissal. | **Completed** — 5-stage progress bar + tap-to-expand stage explanation & local-tracker disclaimer clearly understood. | **Completed** — Zero raw CUIDs; missing washing machine query displayed `"Information not saved"` badge honestly. |
| **Persona C** | **Completed** — Verified dates, notes, and `Escape` dismissal of Service Details modal. | **Completed** — `role="checkbox"` / `aria-checked` and reload persistence verified. | **Completed** — `aria-expanded="true"`, clear non-UC-dispatch disclaimer, and `Escape` dismissal on Recovery modal. | **Completed** — Accurately surfaced open AC issue (`mild water drip near the drain bend`) and abstained on missing appliances. |

### Post-Fix Completion Summary (After Fixes)
- **Total Task Attempts:** `12`
- **Completed:** `12` (**`100%`**)
- **Partially Completed:** `0` (`0%`)
- **Failed:** `0` (`0%`)
- **Task-Wise Completion:** Task 1: `3/3`, Task 2: `3/3`, Task 3: `3/3`, Task 4: `3/3`.
- **Remaining Minor Notes (Low Severity):** Non-category fields in `Add Service Record` / `Update Recovery Status` still lack explicit `htmlFor` attributes; on `/`, mobile drawer sets `inert` on background `<main>` wrapper cleanly while `aria-hidden` evaluates to `""`; when Gemini paraphrases open issues, it may omit the verbatim stage label `"3. Awaiting action"` unless prompted further.
