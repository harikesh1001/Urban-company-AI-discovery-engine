# Final Release-Candidate Evidence Manifest

All 20 screenshots below were captured from the live running local application (`http://localhost:3002`, built from commit `d04fa3b` + uncommitted QA closure fixes `ISS-01`–`ISS-08`) during browser verification (`3f0760d0-c3c5-4d6f-806d-4ac911ff2c57`) on `2026-12-10`.

| Filename | Module | Route | Scenario / State | Viewport | Environment | Result |
|---|---|---|---|---|---|---|
| [01_discovery_overview.png](./01_discovery_overview.png) | Research Overview | `/` | `4572` eligible, `100%` classified, `8489` EvidenceSpans, `Themes 8`, `Opportunities 3` | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [02_research_coverage.png](./02_research_coverage.png) | Research Coverage | `/` | Reconciliation funnel (`12502 → 8674 → 5105 → 4572 → 4572 → 150`) + unreconciled note | `1440×900` | Local (`localhost:3002`) | **PASS WITH LIMITATIONS** |
| [03_evidence_collection.png](./03_evidence_collection.png) | Evidence Collection | `/` | Play Store (`6491/10`), App Store (`2179/57`), Reddit (`4/4` exploratory) | `1440×900` | Local (`localhost:3002`) | **PASS WITH LIMITATIONS** |
| [04_evidence_explorer.png](./04_evidence_explorer.png) | Evidence Explorer | `/` | Paginated `5105` records, `search=AC` filter, zero duplicate fetch on revisit | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [05_ai_classification.png](./05_ai_classification.png) | AI Classification | `/` | `4572/4572 (100%)` combined automated classification, provenance & spans | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [06_themes_insights.png](./06_themes_insights.png) | Themes & Insights | `/` | `8` candidate friction clusters across `4572` records + counterevidence | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [07_customer_journey.png](./07_customer_journey.png) | Customer Journey | `/` | Stage distribution + 4-stage product journey & verbatim spans | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [08_research_copilot.png](./08_research_copilot.png) | Research Copilot | `/` | `GEMINI_GROUNDED_COPILOT` response with `[1]-[10]` citations & counterevidence | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [09_product_strategy.png](./09_product_strategy.png) | Product Strategy & Solution | `/` | `52/55` Companion, `39/55`, `35/55`, sensitivity table preserved | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [10_data_quality_evaluation.png](./10_data_quality_evaluation.png) | Data Quality & Evaluation | `/` | `150` AI adjudication (`75/73/2`), `1.95%` fallback, `0` persisted HumanReview disclosed | `1440×900` | Local (`localhost:3002`) | **PASS WITH LIMITATIONS** |
| [11_companion_home.png](./11_companion_home.png) | Companion Home | `/companion` | Demo Household (`3 assets • 3 services`, `1 open issue`, `1 care reminder`) | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [12_companion_service_history_warranty.png](./12_companion_service_history_warranty.png) | My Services | `/companion` | AC service card (`2026-10-18`, `Warranty expired 2026-11-17`) & details | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [13_companion_care_checklist_reminder.png](./13_companion_care_checklist_reminder.png) | Care & Maintenance | `/companion` | `role="checkbox"` checklist + `2027-03-01` reminder + reload persistence | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [14_companion_issue_recovery_tracker.png](./14_companion_issue_recovery_tracker.png) | Issue Resolution | `/companion` | Expanded issue (`aria-expanded="true"`), 5 stages, local-only disclaimer | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [15_companion_ai_grounded.png](./15_companion_ai_grounded.png) | AI Companion (Grounded) | `/companion` | `"When was my AC last serviced?"` → `Oct 18, 2026` + citation, `0` raw CUIDs | `1440×900` | Local (`localhost:3002`) | **PASS WITH LIMITATIONS** |
| [16_companion_ai_abstention.png](./16_companion_ai_abstention.png) | AI Companion (Abstention) | `/companion` | `"When was my washing machine repaired?"` → `Information not saved` badge | `1440×900` | Local (`localhost:3002`) | **PASS** |
| [17_mobile_nav_drawer.png](./17_mobile_nav_drawer.png) | Mobile Navigation | `/` | Mobile drawer open (`[inert][aria-hidden="true"] > main`) | `390×844` | Local (`localhost:3002`) | **PASS** |
| [18_mobile_companion_390x844.png](./18_mobile_companion_390x844.png) | Companion Mobile | `/companion` | Mobile Home Care view (`0` horizontal overflow) | `390×844` | Local (`localhost:3002`) | **PASS** |
| [19_companion_tablet_768x1024_guided.png](./19_companion_tablet_768x1024_guided.png) | Companion Tablet Guided | `/companion` | Tablet view with in-phone collapsible `Guided Step` / `Why This Matters` sheet | `768×1024` | Local (`localhost:3002`) | **PASS** |
| [20_companion_desktop_1280x800_guided.png](./20_companion_desktop_1280x800_guided.png) | Companion Desktop Guided | `/companion` | 3-column desktop walkthrough (`Guided Experience` \| `390×844` \| `Why This Feature Matters`) | `1280×800` | Local (`localhost:3002`) | **PASS** |
