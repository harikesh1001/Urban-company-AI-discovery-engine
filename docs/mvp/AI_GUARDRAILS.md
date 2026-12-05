# AI Guardrails & Safety Architecture

## 1. Strict Household Data Isolation
- Every query in `/api/companion/*` resolves the household from `resolveAuthenticatedHousehold(req)` (`uc_companion_session` cookie or `x-companion-session` header, matched by `SHA-256` `sessionTokenHash`).
- Updates, deletes, checklist toggles, planner edits, and AI retrieval filter strictly by `householdId`. Cross-household access is rejected (`401`/`404`/`false`).

## 2. Safety-Critical Non-Diagnosis Escalation
`detectSafetyCriticalIssue()` in `src/services/companion/careChecklists.ts` screens every AI Companion question before model execution for electrical hazards (sparking, shock, burning smell, smoke, tripping breakers), gas/combustion hazards (gas leak, LPG, carbon monoxide), plumbing/structural emergencies (burst pipe, flooding, ceiling collapse, structural crack), and technical fault diagnosis requests.
- When triggered, `askHomeCareCompanion()` immediately returns `answerClassification: "SAFETY_ESCALATION"` and `safetyEscalated: true`.
- The Companion refuses to diagnose the fault and directs the customer to switch off the affected appliance/supply if safe and contact a qualified licensed professional or emergency service.

## 3. Insufficient-History Refusal & Anti-Hallucination
- If a household has zero saved records—or zero records matching a history/warranty question—`askHomeCareCompanion()` returns `answerClassification: "INSUFFICIENT_INFO"` (`insufficientInfo: true`), explicitly stating what is missing rather than inventing dates, technician notes, or warranty coverage.

## 4. Provenance Separation & Warranty Disclaimer
- Customer-entered facts are tagged `CUSTOMER_ENTERED` (`SAVED_FACT`).
- Grounded general guidance and disclaimers are tagged `SOURCED_INFO` with explicit citations.
- Optional organization tips are tagged `AI_SUGGESTION`.
- Every checklist and warranty-related answer displays `STANDARD_WARRANTY_DISCLAIMER`: warranty and re-service eligibility depend strictly on actual service provider or manufacturer terms.

## 5. Model Configuration & Deterministic Fallback
- Uses server-side `getConfiguredGeminiModel()` (`gemini-3.5-flash-lite` by default) via `@google/genai` when `GEMINI_API_KEY` is configured.
- Automatically falls back to `DETERMINISTIC_FALLBACK` when `GEMINI_API_KEY` is absent, disabled in tests, or errors—still enforcing retrieval, provenance separation, and safety escalation.
