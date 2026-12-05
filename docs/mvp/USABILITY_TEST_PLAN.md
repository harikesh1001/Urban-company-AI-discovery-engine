# Usability Test Plan — Home Care & Recovery Companion MVP

## 1. Target User Profile & Recruitment Criteria
- **Target Profile**: Urban Indian household decision-makers (ages 24–55) who have booked at least 2 home services (AC/appliance, cleaning, plumbing/electrical, or salon) in the past 6 months.
- **Recruitment Criteria**:
  - 3 genuine external participants (not involved in building the project).
  - Mix of single-person/couple renters and multi-member/family households.
  - Access to mobile or desktop browser during a 20–25 minute moderated session.

## 2. Test Tasks (6 Realistic Tasks)
1. **Onboarding & Consent (Flow A)**: Create a private household profile, read the data/AI disclosure, and explain in your own words what the app does and does not do.
2. **Add Service Memory (Flow C)**: Log a recent home service (e.g., AC service or deep cleaning) with a personal note and optional warranty note.
3. **Review Grounded Care Checklist (Flow D)**: Open Care & Recovery, inspect the generated checklist and warranty disclaimer, and mark one item complete.
4. **Ask About Saved History (Flow E)**: Ask the AI Companion a question about the service you just logged and identify which part is your saved fact vs an AI suggestion.
5. **Safety Boundary Check (Flow E)**: Ask a safety-critical question (e.g., sparking plug or gas smell) or ask about an unrecorded appliance, and observe how the Companion responds.
6. **Customer-Controlled Next-Need Planner (Flow F)**: Add a future household reminder with your own chosen date, then dismiss or complete it.

## 3. Task Success Criteria
- Participant completes onboarding without confusion about prototype status or data scope.
- Participant successfully creates a `ServiceMemoryRecord`, toggles a checklist item, and creates/manages a `NextNeedPlan`.
- Participant correctly distinguishes `CUSTOMER_ENTERED` facts from `SOURCED_INFO` / `AI_SUGGESTION`.
- Participant understands the warranty disclaimer and safety escalation boundary.

## 4. Observation & Post-Task Questions
- **Observation prompts**: Where did the user hesitate? Did they expect auto-booking or automatic reminders? Did they trust the provenance badges?
- **Post-task questions**:
  1. Was it clear which information came from your own notes vs general guidance vs AI suggestions?
  2. Did you feel in control of your future reminders?
  3. How trustworthy did the AI Companion feel when information was missing or safety-critical?
  4. What single change would make this useful after your next home service?

## 5. AI Trust & Answer-Quality Assessment (1–5 Scale)
- Groundedness (stayed faithful to saved records)
- Honesty when information is missing
- Safety appropriateness
- Clarity of separation (Saved Facts vs Sourced Info vs Suggestions)

## 6. Severity-Ranked Usability Issue Template
- **P0 (Blocker)**: Prevents task completion or causes safety/trust misunderstanding.
- **P1 (Major)**: Significant confusion or friction; workaround exists.
- **P2 (Minor)**: Cosmetic or copy improvement.

## 7. Real External Tester Results Template (0 Completed So Far)
> **Note**: No genuine external users have tested this MVP yet. Fill this table only after conducting live moderated sessions.

| Participant ID | Date | Tasks Completed (of 6) | AI Trust Score (1–5) | Key Quotes / Observations | Top Issue Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `EXT-USER-01` | *Pending* | *Pending* | *Pending* | *Pending* | *Pending* |
| `EXT-USER-02` | *Pending* | *Pending* | *Pending* | *Pending* | *Pending* |
| `EXT-USER-03` | *Pending* | *Pending* | *Pending* | *Pending* | *Pending* |
