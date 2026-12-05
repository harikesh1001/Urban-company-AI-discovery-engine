# Analytics & Product Metrics — Home Care & Recovery Companion

## 1. Instrumented Product Events (`ProductAnalyticsEvent`)
Every key customer action is persisted in `ProductAnalyticsEvent` with `householdId`, `metadataJson`, and `isDemo`:
- `PROFILE_CREATED`: Household onboarding completed
- `SERVICE_ADDED`: Customer saved a new `ServiceMemoryRecord`
- `SERVICE_REVISITED`: Customer edited/revisited an existing service record
- `CHECKLIST_OPENED`: Customer reopened/unchecked a care checklist item
- `CHECKLIST_COMPLETED`: Customer completed a grounded or custom care checklist item
- `AI_QUESTION_SUBMITTED`: Customer submitted a question to the AI Companion
- `AI_ANSWER_RATED`: Customer rated an AI Companion answer (1–5 stars)
- `FUTURE_NEED_CREATED`: Customer created a user-controlled future need
- `FUTURE_NEED_DISMISSED`: Customer dismissed or deleted a planned need
- `RETURN_VISIT`: Authenticated household returned to `/companion`

## 2. Real vs. Demo Separation
`getCompanionAnalyticsSummary()` in `src/services/companion/companionService.ts` aggregates `realEventCounts` (`isDemo = false`) separately from `demoEventCounts` (`isDemo = true`). Synthetic demo sessions and automated scenario tests are never counted as real customer validation.

## 3. Target Validation Status
- **Synthetic Scenario Coverage**: 6/6 scenarios (`SYN-SCEN-01`..`SYN-SCEN-06`) verified in automated unit tests (`tests/unit/companion_mvp.test.ts`).
- **Real User Validation**: 0 genuine external users tested in this build phase. Do not claim real-user validation until at least 3 genuine users test the live `/companion` MVP and generate `isDemo = false` telemetry.
