# Performance Report — Final Release-Candidate Validation

**Date:** 2026-12-10  
**Target:** Local Production Build (`npm run start`, `http://localhost:3002`) + Reference Beta Measurements (`https://urban-company-discovery-engine-beta.vercel.app`, commit `d04fa3b`)

---

## 1. Local Production Build API Measurements (`http://localhost:3002`)

Measured via `curl --noproxy '*'` (`task-15192`) on `2026-12-10` while `/` had already warmed server-side TTL caches for overview/synthesis endpoints:

| Endpoint | First Pass (post-`/` warm) | Second Pass (Warm) | HTTP Status | Caching / Deduplication |
|---|---:|---:|---:|---|
| `/api/health` | `1.462s` | `1.142s` | `200` | Live DB ping (`SELECT 1`) |
| `/api/audit/qc` | `0.014s` | `0.003s` | `200` | 5m server TTL cache (`audit:qc:v1`) |
| `/api/analytics` | `0.007s` | `0.002s` | `200` | 5m server TTL cache (`analytics:funnel:v1`) |
| `/api/themes` | `0.008s` | `0.002s` | `200` | 5m server TTL cache (`themes:list:v1`) |
| `/api/themes/suggest` | `0.008s` | `0.003s` | `200` | 5m server TTL cache (`synthesis:all:v1`) |
| `/api/journey` | `0.006s` | `0.003s` | `200` | 5m server TTL cache (`journey:intelligence:v1`) |
| `/api/opportunities` | `0.010s` | `0.003s` | `200` | 5m server TTL cache (`opportunities:list:v1`) |
| `/api/evaluation` | `0.006s` | `0.003s` | `200` | 5m server TTL cache (`evaluation:summary:v1`) |
| `/api/records?page=1&limit=20` | `5.387s` (cold query) | `0.004s` | `200` | 120s server TTL + client `evidenceQueryCache` |
| `/api/companion/profile` | `0.003s` | `0.002s` | `200` | Fast cookie check |
| `/api/copilot` (`POST`) | `5.232s` | N/A (uncached POST) | `200` | Live DB keyword retrieval + Gemini synthesis |

---

## 2. Reference Cold-vs-Warm Serverless Measurements (`urban-company-discovery-engine-beta.vercel.app`, `d04fa3b`)

Previously measured against a cold serverless instance on `2026-12-07` (`task-14928`):

| Endpoint | Cold Hit | Warm Hit | Improvement |
|---|---:|---:|---:|
| `/api/audit/qc` | `3.99s` | `0.073s` | **55× faster** |
| `/api/analytics` | `6.16s` | `0.469s` | **13× faster** |
| `/api/themes` | `1.36s` | `0.064s` | **21× faster** |
| `/api/themes/suggest` | `6.19s` | `0.144s` | **43× faster** |
| `/api/journey` | `4.90s` | `0.063s` | **78× faster** |
| `/api/opportunities` | `1.50s` | `0.068s` | **22× faster** |
| `/api/evaluation` | `1.85s` | `0.309s` | **6× faster** |
| `/api/records?page=1&limit=20` | `5.48s` | `0.065s` | **84× faster** |

---

## 3. Loading, Progress & Deduplication Verification

- **Client Tab-Switch Deduplication (`Evidence Explorer`):** Confirmed `0` duplicate `/api/records` requests on tab revisit (`2` requests before switch -> `2` after revisit).
- **Progress Feedback (`ModuleProgressBanner`):**
  - Multi-request modules (`Research Overview`, `Themes & Insights`) compute real completion percentages (`0% → 100%`) as parallel requests settle.
  - Single-request modules (`Customer Journey`, `Product Strategy`, `Data Quality`, `Evidence Explorer`, `AI Classification`, `Research Copilot`) use explicitly indeterminate progress bars (`aria-valuetext`) rather than simulated percentages.
- **Remaining Bottlenecks:** Cold Supabase PostgreSQL round-trips for `/api/records` (`~5.4s`) and `/api/copilot` (`~5.2s`, uncached live synthesis) remain noticeable on first uncached load, though mitigated by `ModuleProgressBanner`, TTL caching, and `Retry` error handling.
