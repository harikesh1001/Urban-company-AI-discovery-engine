# 08 — MVP Implementation and Technical Architecture

**Canonical Sources:** `src/app/page.tsx`, `src/app/companion/page.tsx`, `src/components/companion/*`, `src/services/companion/*`, `prisma/schema.prisma`, `docs/final-validation/evidence/MANIFEST.md`

---

## 1. Application Structure & Routes

- **Research Workspace (`/`):** 10-module Discovery Engine (`WorkspaceShell.tsx`) covering `Research Overview`, `Research Coverage`, `Evidence Collection`, `Evidence Explorer`, `AI Classification`, `Themes & Insights`, `Customer Journey`, `Research Copilot`, `Product Strategy & Solution`, and `Data Quality & Evaluation`.
- **Consumer Companion (`/companion`):** 3-destination mobile-first app (`Home`, `My Home`, `AI Companion`) rendered full-screen on mobile and inside a `390×844` smartphone frame on desktop (`CompanionShell.tsx`), accompanied by left/right walkthrough & Product Value panels when Guided Scenarios are active.
- **API Surface (`29` routes built):** Research APIs (`/api/health`, `/api/audit/qc`, `/api/analytics`, `/api/records`, `/api/themes`, `/api/themes/suggest`, `/api/journey`, `/api/opportunities`, `/api/evaluation`, `/api/copilot`) + Companion APIs (`/api/companion/profile`, `/api/companion/services`, `/api/companion/checklists`, `/api/companion/planner`, `/api/companion/ask`, `/api/companion/analytics`).

```mermaid
flowchart TB
  UI["Next.js 15 App Router UI<br/>(/ Discovery Engine & /companion Mobile App)"] --> API["Next.js Route Handlers (29 routes)<br/>+ CSRF & Session Cookie Auth"]
  API --> CACHE["5m/2m TTL Cache + In-Flight Dedup<br/>(src/lib/ttlCache.ts)"]
  API --> AI["Gemini API (optional) +<br/>Deterministic Grounded Fallback"]
  CACHE & API --> DB["PostgreSQL (Supabase via Prisma)<br/>Research + Isolated Household Models"]
```
*Title: Implemented MVP Technical Architecture | Source: `src/app/*`, `src/lib/*`, `src/services/*` | Note: Local demo household (`isDemo: true`) is isolated from live Urban Company systems.*

---

## 2. Household Isolation, AI Companion Retrieval & Persistence

- **Household Session Isolation (`src/services/companion/auth.ts`, `security.ts`):** Scoped via HTTP-only `uc_companion_session` cookie (SHA-256 token hash) with same-origin CSRF checks and sliding-window rate limiting (`10 req/min` on `/api/companion/ask`). Demo households (`isDemo: true`) are stored separately from customer-entered households.
- **AI Companion Retrieval (`src/services/companion/aiCompanion.ts`):**
  1. Checks `detectSafetyCriticalIssue(question)` first (`SAFETY_ESCALATION`).
  2. Queries `serviceMemoryRecord`, `careChecklistItem` (open `[RECOVERY | ...]` issues), and `nextNeedPlan` (upcoming reminders) in parallel, scoped strictly to `householdId`.
  3. Strips raw database CUIDs (`RecordID=`) from Gemini prompts, abstains with `INSUFFICIENT_INFO` (`Information not saved` badge) when history is missing, and falls back deterministically when `GEMINI_API_KEY` is unavailable.
- **Loading, Progress & Error States:** `ModuleProgressBanner` (real `%` on multi-request Discovery loads; indeterminate bars on single-request calls), `ModuleErrorBanner` with `Retry`, and inline `role="alert"` validation inside Companion bottom sheets.

---

## 3. Verified Implementation Evidence (`docs/final-validation/evidence/`)

- **Discovery Engine (`/`):**
  - Overview: [01_discovery_overview.png](../final-validation/evidence/01_discovery_overview.png)
  - Themes & Insights: [06_themes_insights.png](../final-validation/evidence/06_themes_insights.png)
  - Research Copilot: [08_research_copilot.png](../final-validation/evidence/08_research_copilot.png)
  - Product Strategy & Solution: [09_product_strategy.png](../final-validation/evidence/09_product_strategy.png)
- **Home Care Companion (`/companion`):**
  - Home Dashboard (`1440×900`): [11_companion_home.png](../final-validation/evidence/11_companion_home.png)
  - Service History & Expired Warranty: [12_companion_service_history_warranty.png](../final-validation/evidence/12_companion_service_history_warranty.png)
  - Care Checklist & `2027-03-01` Reminder: [13_companion_care_checklist_reminder.png](../final-validation/evidence/13_companion_care_checklist_reminder.png)
  - Expanded 5-Stage Issue Tracker: [14_companion_issue_recovery_tracker.png](../final-validation/evidence/14_companion_issue_recovery_tracker.png)
  - AI Grounded Answer & Abstention: [15_companion_ai_grounded.png](../final-validation/evidence/15_companion_ai_grounded.png), [16_companion_ai_abstention.png](../final-validation/evidence/16_companion_ai_abstention.png)
  - Desktop Guided Walkthrough (3-Column, `1280×800`): [20_companion_desktop_1280x800_guided.png](../final-validation/evidence/20_companion_desktop_1280x800_guided.png)
  - Mobile View (`390×844`): [18_mobile_companion_390x844.png](../final-validation/evidence/18_mobile_companion_390x844.png)
