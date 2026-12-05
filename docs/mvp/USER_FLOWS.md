# User Flows — Home Care & Recovery Companion

## Flow A — Onboarding & Transparent Consent
- New visitors choose between creating a private household profile (`displayName`, optional `city`, `homeSize`, `householdType`) with mandatory acceptance of the **Transparent Data & AI Usage Disclosure**, or launching an isolated **Demo Household** (`isDemo: true`) pre-seeded with synthetic sample records.
- Creates a `HouseholdProfile` with a random 32-byte session token stored as an HTTP-only cookie (`uc_companion_session`) and hashed (`SHA-256`) in PostgreSQL.

## Flow B — Home Dashboard
- Displays the household summary, chronological Service Timeline, open Care Checklists count, and planned Next-Need items.
- Cold-start households see a clear call-to-action to add their first service record—no fabricated past history or auto-inferred demand.

## Flow C — Service Memory
- Customers create, edit, and delete `ServiceMemoryRecord` entries across 6 categories (`AC_APPLIANCE`, `HOME_CLEANING`, `SALON_SPA`, `REPAIR_MAINTENANCE`, `MULTI_CATEGORY`, `OTHER_OR_UNSPECIFIED`).
- Every record is visually badged `CUSTOMER_ENTERED` and supports optional provider/appliance name, personal notes, reference URL, and warranty note/expiry date.

## Flow D — Care & Recovery Checklists
- Adding a service record generates grounded `SOURCED_GUIDANCE` checklist items with explicit `sourceCitation` and `warrantyDisclaimer`.
- Customers can toggle checklist completion and save their own `CUSTOMER_ENTERED` care instructions.

## Flow E — AI Companion
- Retrieves only the authenticated household's `ServiceMemoryRecord`s before answering.
- Separates **Saved Household Facts** (`CUSTOMER_ENTERED`), **Sourced Guidance / Disclaimers** (`SOURCED_INFO`), and **AI Organization Suggestions** (`AI_SUGGESTION`).
- Allows 1–5 star rating of each response (`AI_ANSWER_RATED`).

## Flow F — Customer-Controlled Next-Need Planner
- Customers add, complete, dismiss, or delete future household needs with their own chosen target date and reminder note (`userControlled: true`).
- Never auto-infers due dates and never shows unsolicited booking prompts.
