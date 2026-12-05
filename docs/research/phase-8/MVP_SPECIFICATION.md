# MVP Specification — Customer-Controlled Home Care & Post-Service Continuity Companion (Provisional)

- **Target User:** Urban Company core-category customers (AC/Appliance, Home Cleaning, Salon/Spa, Repair/Maintenance) after a completed anchor booking.
- **Problem:** Customers face opaque post-service support/warranty resolution (`783` support/refund records in corpus) and lose structured household service context between episodic needs, leading them to default to ad-hoc local contacts or hesitate to rebook.
- **Primary Job-to-be-Done:** *"After a home service is completed, help me keep a clear record of what was done, understand warranty/care expectations without fighting a chatbot, and easily plan my next household need when it genuinely arises."*

## Core User Journey
1. **Post-Service Summary & Care Record:** Customer views/logs completed service details (category, date, warranty window, care notes—customer-controlled, no private UC scraping).
2. **Guided Recovery & Policy Clarity:** If an issue arises, AI structures the warranty/policy status and exact next step clearly (no deceptive cashback loops).
3. **Need-Triggered Next-Need Check (Pull, Not Push):** Customer logs or asks about an upcoming household need; AI maps it to relevant core UC scope, transparent expectations, and local-vs-UC trade-offs honestly.

## AI Capabilities, Inputs & Outputs
- **Model:** `gemini-3.5-flash-lite` (rate-limited, deterministic fallback, grounded JSON).
- **Inputs:** Customer-entered service log / issue description + grounded UC policy/category context.
- **Outputs:** Structured service memory card, transparent warranty/recovery checklist, and non-promotional next-need guidance.

## Safety, Consent & Guardrails
- **Zero-Discount & No-Spam:** No coupons, memberships, price changes, or unsolicited marketing nudges.
- **Read-Only / No Side Effects:** Does NOT place automated bookings, process payments, or message professionals.
- **Privacy:** No home addresses, phone numbers, or private invoices stored; explicit user consent.
- **Success Metrics & Guardrails:**
  - *Primary:* 90-day core repeat booking rate (excluding InstaHelp, redos, warranty claims, refunds).
  - *Guardrails:* Support escalation satisfaction, zero notification opt-out spike, zero hallucinated warranty claims.
- **Test Scenarios:** Tested against the 6 `SYNTHETIC_TEST_SCENARIO` profiles in `SYNTHETIC_SCENARIO_SET.md` and >= 3 real target-segment usability test users.
