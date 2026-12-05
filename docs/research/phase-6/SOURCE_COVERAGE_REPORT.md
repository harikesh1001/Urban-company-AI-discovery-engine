# Source Coverage & Data Quality Report — Phase 6

## 1. Platform Coverage (`4,211` Empirical Occurrences)
- **`GOOGLE_PLAY`:** `2,502` occurrences (`59.4%` of 4,211) across 5 runs (`com.urbanclap.urbanclap`).
- **`APP_STORE`:** `1,705` occurrences (`40.5%` of 4,211) across 47 runs (`in`, `ae`, `sg`, `sa` storefronts).
- **`REDDIT`:** `4` browser-verified occurrences (`0.1%` of 4,211) across 4 runs.
- **`SYNTHETIC_HARNESS`:** `0` occurrences (`0.0%` — strictly excluded from empirical totals).

## 2. Language Distribution (`3,908` Unique Records)
- English (`en`): **3,862** (`98.8%`)
- Hinglish (`hi-Latn`): **41** (`1.0%`)
- Hindi Devanagari (`hi`): **5** (`0.1%`)

## 3. Deduplication & PII Hygiene
- Deduplicated `4,211` occurrences into `3,908` unique `SourceRecord`s (`303` cross-run/cross-sort duplicates linked without losing provenance).
- `sanitizePii` and `createSourceScopedPseudonym` ran on 100% of ingested records prior to persistence.
