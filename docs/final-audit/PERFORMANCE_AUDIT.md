# Phase 7 — Performance Audit & Optimization

**Audit Date:** 2026-12-07

## 1. Root Causes of Slowness Identified

1. **Uncached Full-Corpus Aggregations**:
   - `getEvidenceFunnelAnalytics()` (`src/services/analytics.ts`) executed 20 parallel Prisma queries and fetched `4,572` `AIClassification` rows + `8,674` `SourceOccurrence` rows (including JSON blobs) on every `/api/analytics` request.
   - `getEvidenceLedDiscoverySynthesis()` (`src/services/discoverySynthesis.ts`) fetched all `4,572` classified records with `evidenceSpans` and `occurrences` on every `/api/themes/suggest` call.
   - `getCustomerJourneyIntelligence()` (`src/services/journeyIntelligence.ts`) ran an uncached `4,572`-record query on every `/api/journey` call.
2. **Repeated Tab-Switch Fetches**:
   - `ThemesInsightsSection.tsx` re-fetched `/api/themes/suggest` every time the user visited the `Themes & Insights` tab.
3. **Missing CDN Cache Headers**:
   - Read-only research API routes (`/api/analytics`, `/api/themes/suggest`, `/api/journey`) returned no `Cache-Control` headers.

## 2. Optimizations Implemented

1. **Server-Side TTL Cache + In-Flight Deduplication** (`src/lib/ttlCache.ts`):
   - Added `getOrComputeCached(key, 300_000, compute)` (5-minute TTL, automatically bypassed in Vitest so mocked unit tests remain isolated) around:
     - `getEvidenceFunnelAnalytics()` (`analytics:funnel:v1`)
     - `getEvidenceLedDiscoverySynthesis()` (`synthesis:all:v1` / `synthesis:non-offline:v1`)
     - `getCustomerJourneyIntelligence()` (`journey:intelligence:v1`)
2. **Vercel Edge / CDN Caching**:
   - Added `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` to `/api/analytics`, `/api/themes/suggest`, and `/api/journey`.
3. **Client-Side Tab Cache**:
   - Cached the `/api/themes/suggest` payload in `ThemesInsightsSection.tsx` so switching back and forth between tabs renders immediately (`< 1ms`) unless explicitly refreshed.
4. **Search & Pagination Already Present**:
   - `EvidenceLibrarySection.tsx` uses 300ms debounced search and 20-record server-side pagination via `/api/records`.

## 3. Before / After Latency Measurements (Direct Node / Supabase)

| Service Function | Before (Uncached Cold Read) | After (Warm In-Memory Cache) |
|---|---:|---:|
| `getEvidenceFunnelAnalytics()` | 23,564 ms | **< 1 ms** (`0 ms`) |
| `getEvidenceLedDiscoverySynthesis()` | 35,883 ms | **< 1 ms** (`0 ms`) |
| `getCustomerJourneyIntelligence()` | ~20–30 s (full-corpus join) | **< 1 ms** (`0 ms`) |
