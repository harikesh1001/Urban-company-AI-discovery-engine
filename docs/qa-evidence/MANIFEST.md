# Browser QA Evidence Manifest

All screenshots below were captured against the running local MVP (`http://localhost:3002`) during browser verification (`17c74cf6-305b-4ffc-a151-af3ec61e243d`) after all targeted QA closure fixes and technical gates passed.

| File | Route | Viewport | Scenario / State Verified |
|---|---|---|---|
| [01_desktop_companion_home.png](./01_desktop_companion_home.png) | `/companion` | `1440×900` | Demo Household Home Dashboard (`3 assets • 3 services`, `1 open issue`, `1 care reminder`, `40px` `Manage` / `View All` controls) |
| [02_desktop_my_services_warranty.png](./02_desktop_my_services_warranty.png) | `/companion` | `1440×900` | `My Home → My Services`: AC service history card with expired warranty qualifier (`Warranty expired 2026-11-17`) |
| [03_desktop_add_service_validation_error.png](./03_desktop_add_service_validation_error.png) | `/companion` | `1440×900` | `Add Service Record` modal: inline validation alert (`"Service title must be at least 2 characters."`) & full `htmlFor`/`id` label associations |
| [04_desktop_care_checklist.png](./04_desktop_care_checklist.png) | `/companion` | `1440×900` | `My Home → Care`: 6 checklist items with `role="checkbox"` and `aria-checked` state |
| [05_desktop_care_reminder_2027_03_01.png](./05_desktop_care_reminder_2027_03_01.png) | `/companion` | `1440×900` | `My Home → Care`: seeded demo maintenance reminder dated `2027-03-01` (`Check AC filter mesh before summer peak`) |
| [06_desktop_expanded_issue_tracker.png](./06_desktop_expanded_issue_tracker.png) | `/companion` | `1440×900` | `My Home → Issues`: expanded issue card (`aria-expanded="true"`) showing Stage 3/5 guidance, linked service, and local-only disclaimer |
| [07_desktop_ai_grounded_answer.png](./07_desktop_ai_grounded_answer.png) | `/companion` | `1440×900` | `AI Companion`: grounded answer for `"When was my AC last serviced?"` (`2026-10-18`, citation chip, `0` raw CUIDs) |
| [08_desktop_ai_abstention.png](./08_desktop_ai_abstention.png) | `/companion` | `1440×900` | `AI Companion`: honest abstention for `"When was my washing machine repaired?"` with `"Information not saved"` badge |
| [09_tablet_research_overview.png](./09_tablet_research_overview.png) | `/` | `768×1024` | Discovery Engine `Research Overview` tablet layout (`4572` eligible records, `8489` evidence spans, `100%` coverage) |
| [10_mobile_drawer_open.png](./10_mobile_drawer_open.png) | `/` | `390×844` | Mobile navigation drawer open with background `[inert][aria-hidden="true"]` focus isolation |
| [11_mobile_companion.png](./11_mobile_companion.png) | `/companion` | `390×844` | Mobile Home Care Companion layout (`0` horizontal overflow) |
