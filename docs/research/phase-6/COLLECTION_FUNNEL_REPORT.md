# Collection Funnel Report — Phase 6 (Measured)

**Measured Date:** 2026-12-02 (from live Supabase PostgreSQL, excluding `SYNTHETIC_TEST_FIXTURE`)

| Stage | Description | Count | % (Exact Denominator) |
| :--- | :--- | ---: | :--- |
| **Stage A** | Raw `SourceOccurrence`s persisted | **4,211** | 100.0% (4,211/4,211) |
| **Stage B** | Unique normalized `SourceRecord`s | **3,908** | 92.8% (3,908/4,211 occurrences) |
| **Stage C** | Broadly relevant (`UC_OR_HOME_SERVICES`) | **3,577** | 91.5% (3,577/3,908 unique) |
| **Stage D** | Completed service (`COMPLETED_SERVICE`) | **1,394** | 35.7% (1,394/3,908 unique) |
| **Stage D** | Support / Refund (`SUPPORT_OR_REFUND`) | **783** | 20.0% (783/3,908 unique) |
| **Stage D** | Booking / Cancellation | **456** | 11.7% (456/3,908 unique) |
| **Stage D** | App UX only (`APP_UX`) | **376** | 9.6% (376/3,908 unique) |
| **Stage E** | Explicit repeat (`EXPLICIT_REPEAT`) | **186** | 4.8% (186/3,908 unique) |
| **Stage E** | Explicit switching (`EXPLICIT_SWITCHING`) | **110** | 2.8% (110/3,908 unique) |
| **Stage E** | Explicit non-return (`EXPLICIT_NON_RETURN`) | **28** | 0.7% (28/3,908 unique) |
| **Stage E** | Unknown subsequent behavior | **3,584** | 91.7% (3,584/3,908 unique) |
| **Exclusions** | InstaHelp-only (`226`) + short/incomplete (`153`) | **379** | 9.7% (379/3,908 unique) |
| **Eligible** | Eligible for Stage 2 (`3,908 - 379`) | **3,529** | 90.3% (3,529/3,908 unique) |
| **Stage F** | Deep Gemini 3.5 Flash Lite classified | **73** | 2.1% (73/3,529 eligible) |
