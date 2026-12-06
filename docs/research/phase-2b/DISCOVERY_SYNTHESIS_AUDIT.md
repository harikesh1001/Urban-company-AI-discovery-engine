# Phase 2B — Discovery Synthesis & Sensitivity Audit

**Synthesis Service:** `src/services/discoverySynthesis.ts` (`GET /api/themes/suggest`)  
**Empirical Denominator:** `4,572` unique eligible `SourceRecord`s (`SYNTHETIC_SCENARIO` library of `12` probes strictly excluded).

---

## 1. Six Largest Exploratory Themes (Updated `offline-heuristic-v2.1.0`, `4,572`-Record Corpus)

| Rank | Friction Category | Unique Records (`v2.1.0` vs `v2.0.0`) | `AI_CANDIDATE` | `DETERMINISTIC_FALLBACK` | `OFFLINE_HEURISTIC` | Driven >75% by Offline? | Positive / Mixed Counterevidence |
| ---: | --- | ---: | ---: | ---: | ---: | :---: | ---: |
| 1 | `NONE_OR_PRAISE` | **1,782** (-104) | 194 | 18 | 1,570 | **Yes (88.1%)** | 1,776 |
| 2 | `SERVICE_QUALITY` | **1,374** (+75) | 157 | 10 | 1,207 | **Yes (87.8%)** | 172 |
| 3 | `OTHER_UNCATEGORIZED` | **1,013** (-16) | 31 | 44 | 938 | **Yes (92.6%)** | 2 |
| 4 | `WARRANTY_SUPPORT` | **919** (0) | 152 | 3 | 764 | **Yes (83.1%)** | 103 |
| 5 | `TIMING_DELAYS` | **492** (-1) | 167 | 10 | 315 | No (64.0%) | 65 |
| 6 | `PROFESSIONAL_CONDUCT` | **476** (+30) | 101 | 3 | 372 | **Yes (78.2%)** | 86 |

*Note: Counts represent unique `SourceRecord`s in the collected public review sample, NOT unique Urban Company customers or population-level market prevalence.*

---

## 2. Opportunity Candidate Sensitivity Analysis (Full `4,572` vs. Excluding `OFFLINE_HEURISTIC` `729`)

| Opportunity Candidate | Full Corpus (`4,572`, `v2.1.0`) Support / Positive | Full Status | Excluding Offline (`729`) Support / Positive | `729`-Only Status |
| --- | :---: | --- | :---: | --- |
| **1. Home Care & Recovery Companion** | `1,778` (+63) / `1,792` (-104) | `MIXED_CHALLENGED_BY_POSITIVE_SIGNALS` | `271` / `222` | `SUPPORTED_FOR_EXPLORATION` |
| **2. Direct Warranty & Damage Resolution Fast-Track** | `1,026` / `1,792` | `MIXED_CHALLENGED_BY_POSITIVE_SIGNALS` | `233` / `222` | `SUPPORTED_FOR_EXPLORATION` |
| **3. Pre-Visit Pricing & Rate-Card Transparency** | `237` (-4) / `1,792` | `MIXED_CHALLENGED_BY_POSITIVE_SIGNALS` | `117` / `222` | `MIXED_CHALLENGED_BY_POSITIVE_SIGNALS` |

### Key Sensitivity Findings
1. **Relative Opportunity Ordering Unchanged:** Across both denominators (`4,572` and `729`), the ordering remains `Companion > Warranty Fast-Track > Pricing Transparency`.
2. **Assessment Status Shifts:** Excluding `OFFLINE_HEURISTIC` flips Companion and Warranty Fast-Track to `SUPPORTED_FOR_EXPLORATION` because `OFFLINE_HEURISTIC` generated a higher share of `NONE_OR_PRAISE` (`43.56%` vs `30.31%` in Gemini).
3. **Friction Ranking Shifts:** In the `729`-record Gemini+Fallback subset, `TIMING_DELAYS` (`177`) is the **#1 negative friction** ahead of `SERVICE_QUALITY` (`167`), and `PRICING_SURCHARGES` rises from `5.27%` (`241/4572`) to `16.05%` (`117/729`).
4. **Synthetic Exclusion:** The `12` synthetic scenarios in `SYNTHETIC_SCENARIO_LIBRARY` are never counted in empirical denominators or opportunity rankings.
