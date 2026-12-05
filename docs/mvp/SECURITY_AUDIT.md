# Security Audit — Home Care & Recovery Companion MVP (Phase 10)

## 1. Audit Scope
Traced actual request execution across:
- `src/services/companion/auth.ts`
- `src/services/companion/security.ts`
- `src/services/companion/companionService.ts`
- All `/api/companion/*` routes (`profile`, `services`, `checklists`, `ask`, `planner`, `analytics`) and `/api/health`
- `prisma/schema.prisma` (`HouseholdProfile`, `ServiceMemoryRecord`, `CareChecklistItem`, `CompanionInteraction`, `NextNeedPlan`, `ProductAnalyticsEvent`)

## 2. Vulnerabilities Found & Fixed in Phase 10
1. **Missing Server-Side Session Expiration & Revocation**:
   - *Finding*: Phase 9 only set cookie `maxAge` (30 days) on the browser; `DELETE /api/companion/profile` cleared the cookie without invalidating `sessionTokenHash` in PostgreSQL, and `x-companion-session` tokens had no server-side expiry check.
   - *Fix*: Added `sessionExpiresAt` and `revokedAt` to `HouseholdProfile`; `resolveAuthenticatedHousehold()` rejects revoked or expired sessions with `401`; `DELETE /api/companion/profile` calls `revokeHouseholdSession(household.id)`.
2. **Missing CSRF Origin Verification on Cookie-Authenticated Mutations**:
   - *Finding*: `POST`, `PATCH`, and `DELETE` endpoints relied solely on `SameSite=Lax` without checking `Origin`/`Referer` headers.
   - *Fix*: Added `verifySameOriginMutation(req)` in `src/services/companion/security.ts` rejecting cross-origin browser mutations with `403`.
3. **Unbounded JSON Payloads & Unsafe `referenceUrl` Protocols**:
   - *Finding*: Routes called `req.json()` without byte limits and accepted arbitrary URL schemes (e.g., `javascript:`) in `referenceUrl`.
   - *Fix*: Added `parseSafeJsonBody(req, 32768)` returning `413` on payloads > 32 KB and `400` on malformed JSON; enforced `http://`/`https://` protocol validation via `isSafeHttpUrl()`.
4. **No Rate Limiting on Gemini AI Endpoint (`/api/companion/ask`)**:
   - *Finding*: Repeated calls to `POST /api/companion/ask` could exhaust `GEMINI_API_KEY` quota.
   - *Fix*: Added sliding-window rate limiter (`checkSlidingWindowRateLimit`, 10 requests / 60s per household) returning `429` with `Retry-After`.
5. **Internal Error Leakage & Analytics Origin Granularity**:
   - *Finding*: `catch` blocks returned raw `err.message` strings and `ProductAnalyticsEvent` did not distinguish `DEMO` from `SYNTHETIC_TEST`.
   - *Fix*: Sanitized all 500 error responses (including `/api/health`) and added `eventOrigin` (`REAL_USER`, `DEMO`, `SYNTHETIC_TEST`) to `HouseholdProfile` and `ProductAnalyticsEvent`.

## 3. Remaining Security Limitations
- **In-Memory Rate Limiter**: `checkSlidingWindowRateLimit` stores buckets in process memory; across multi-instance serverless deployments, a shared store (e.g., Redis/Upstash) is required for global rate-limit enforcement.
- **Session Recovery**: Because households are pseudonymous session-based (no email/password or OAuth login in this MVP), clearing browser cookies without saving the session token ends access to that household workspace.
- **No Automated Penetration Test / Live DAST**: Security verification relies on automated Vitest route-level tests with an in-memory `@/lib/db` mock rather than an external penetration test against a deployed production URL.
