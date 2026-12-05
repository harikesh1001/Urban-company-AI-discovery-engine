# Phase 4E User Review Queue & Primary Research Checklist

**Status:** All 13 AI classifications (`gemini-3.5-flash-lite`) are `PENDING_REVIEW`. None have been marked human-approved.

## 1. Human Classification Review Checklist (13 Eligible Records)
For each record below, mark one decision: `[1] Correct as written` | `[2] Partially correct; requires correction` | `[3] Incorrect` | `[4] Insufficient evidence to classify`.

### 1. EV-001 (REDDIT) — Status: `PENDING_REVIEW`
- **Excerpt:** Not at all good. I had once called AC service men through their App. Top class frauds. Without even switching on the AC, they confidently told me that the Compressor was damaged and needed to be replaced. It's like they knew only two things. Replacing Compressor or Filling up Gas.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`EXPLICIT_NON_RETURN_REPORTED`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"NEGATIVE","serviceCategory":"AC_APPLIANCE","frictionCategory":"SERVICE_QUALITY"}]
- **AI Explanation:** The customer explicitly reports using the Urban Company app for an AC service where professionals falsely claimed the compressor was damaged without testing it. Past tense and 'once' indicate non-return.
- **Validated Evidence Spans (3):** "I had once called AC service men through their App. Top class frauds." [17:86] (FRICTION); "Without even switching on the AC, they confidently told me that the Compressor was damaged and needed to be replaced." [87:204] (FRICTION); "I had once" [17:27] (NON_RETURN_REPORTED)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 2. EV-002 (REDDIT) — Status: `PENDING_REVIEW`
- **Excerpt:** I've been getting my ACs serviced from UC for the past 6-7 years and honestly never had any major issues. This year too I got 4 of my ACs serviced and everything was fine except one AC that later had a PCB issue. When I contacted them about it, they replaced the Rs 1600 PCB completely free of cost.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`REPEAT_BOOKING_EXPLICITLY_REPORTED`, Tags=[{"journeyStage":"POST_SERVICE","aspectSentiment":"POSITIVE","serviceCategory":"AC_APPLIANCE","frictionCategory":"WARRANTY_SUPPORT"}]
- **AI Explanation:** The customer explicitly reports long-term repeat usage of Urban Company for AC servicing over 6-7 years and praises their warranty/customer support in resolving a post-service PCB issue completely free of cost.
- **Validated Evidence Spans (3):** "I've been getting my ACs serviced from UC for the past 6-7 years" [0:64] (REPEAT_REPORTED); "honestly never had any major issues" [69:104] (PRAISE); "they replaced the Rs 1600 PCB completely free of cost" [245:298] (COUNTEREVIDENCE_CONTEXT)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 3. EV-003 (REDDIT) — Status: `PENDING_REVIEW`
- **Excerpt:** I think urban company is one the most useful start ups in service industry. Its my go to for any home related work from the smallest service like fixing a leaking tap to repainting complete home. I have never faced any issues till date, the people who come are extremely professional and most of the time very skilled at their job.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`REPEAT_BOOKING_EXPLICITLY_REPORTED`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"POSITIVE","serviceCategory":"MULTI_CATEGORY","frictionCategory":"NONE_OR_PRAISE"}]
- **AI Explanation:** The user explicitly identifies Urban Company as their go-to service provider for multiple home tasks, reports repeat usage without issues, and praises the professionalism and skill of the workers.
- **Validated Evidence Spans (3):** "urban company is one the most useful start ups in service industry" [8:74] (PRAISE); "Its my go to for any home related work from the smallest service like fixing a leaking tap to repainting complete home." [76:195] (REPEAT_REPORTED); "I have never faced any issues till date, the people who come are extremely professional and most of the time very skilled at their job." [196:331] (PRAISE)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 4. EV-004 (REDDIT) — Status: `PENDING_REVIEW`
- **Excerpt:** Have been using Urban Company since 3-4 years. Extremely reliable and safe. Have used all kinds of service from hair, face, massage, nails, hair styling, bathroom/balcony cleaning, painting, carpenter, etc. 95% times the service has been excellent and other times it has been good if not excellent. I prefer UC over parlours for salon services because I feel the time and efforts put into the service for the price is much more than in parlours.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`REPEAT_BOOKING_EXPLICITLY_REPORTED`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"POSITIVE","serviceCategory":"MULTI_CATEGORY","frictionCategory":"NONE_OR_PRAISE"}]
- **AI Explanation:** The customer explicitly states long-term usage over 3-4 years across multiple services with highly positive sentiment regarding reliability, safety, and quality.
- **Validated Evidence Spans (2):** "Have been using Urban Company since 3-4 years. Extremely reliable and safe." [0:75] (PRAISE); "95% times the service has been excellent and other times it has been good if not excellent." [207:298] (PRAISE)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 5. EV-005 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** Nowadays, Urban Company seems to be relying heavily on Ria, its chatbot, which does not genuinely understand or address customers' problems. Instead, it simply offers cashback without understanding the seriousness of the issue or resolving the actual concern. This is [NAME_REDACTED]. Another serious concern is the lack of transparency and potential overcharging by service professionals.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 0.95 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`NO_REPEAT_INFORMATION`, Tags=[{"journeyStage":"POST_SERVICE","aspectSentiment":"NEGATIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"APP_UX"},{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"NEGATIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"PRICING_SURCHARGES"}]
- **AI Explanation:** The customer explicitly mentions Urban Company and its chatbot Ria, complaining about poor customer support and potential overcharging by professionals.
- **Validated Evidence Spans (2):** "Urban Company seems to be relying heavily on Ria, its chatbot, which does not genuinely understand or address customers' problems." [10:140] (FRICTION); "Another serious concern is the lack of transparency and potential overcharging by service professionals." [285:389] (FRICTION)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 6. EV-006 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** The bot does not understand and always cancels services. Not easy to get connected to an agent. Agents do not help and always provide false promises and say they will call but never call when they do not have a solution and say they have a technical issue. Worst service and worst experience. Do not use this app or services.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`EXPLICIT_NON_RETURN_REPORTED`, Tags=[{"journeyStage":"POST_SERVICE","aspectSentiment":"NEGATIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"APP_UX"}]
- **AI Explanation:** The customer explicitly expresses severe dissatisfaction with the bot, customer support agents, and the overall app/service experience, concluding with a recommendation not to use the app or services.
- **Validated Evidence Spans (4):** "The bot does not understand and always cancels services." [0:56] (FRICTION); "Not easy to get connected to an agent." [57:95] (FRICTION); "Agents do not help and always provide false promises and say they will call but never call" [96:186] (FRICTION); "Worst service and worst experience. Do not use this app or services." [257:325] (NON_RETURN_REPORTED)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 7. EV-007 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** Superb experience! Trained Professional staff! Excellent execution
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 0.95 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`NO_REPEAT_INFORMATION`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"POSITIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"NONE_OR_PRAISE"}]
- **AI Explanation:** The feedback explicitly praises the overall experience, professional staff, and execution, indicating a highly positive service delivery without mentioning specific service categories or repeat behaviors.
- **Validated Evidence Spans (3):** "Superb experience!" [0:18] (PRAISE); "Trained Professional staff!" [19:46] (PRAISE); "Excellent execution" [47:66] (PRAISE)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 8. EV-008 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** They have their own unclear policies which they do not disclose at time of booking but will give reasons to cancel booking stating those policies. Dont use this app.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 0.95 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`EXPLICIT_NON_RETURN_REPORTED`, Tags=[{"journeyStage":"PRE_BOOKING","aspectSentiment":"NEGATIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"OTHER_UNCATEGORIZED"}]
- **AI Explanation:** The user explicitly complains about undisclosed booking cancellation policies and advises against using the app, directly targeting Urban Company.
- **Validated Evidence Spans (2):** "They have their own unclear policies which they do not disclose at time of booking but will give reasons to cancel booking stating those policies." [0:146] (FRICTION); "Dont use this app." [147:165] (NON_RETURN_REPORTED)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 9. EV-009 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** Don't purchase their products. Their after sales support is abysmal and their support is unprofessional and rude and manipulative
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 0.95 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`NO_REPEAT_INFORMATION`, Tags=[{"journeyStage":"POST_SERVICE","aspectSentiment":"NEGATIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"WARRANTY_SUPPORT"}]
- **AI Explanation:** The customer explicitly complains about the after-sales support being abysmal, unprofessional, rude, and manipulative, indicating a negative post-service support experience with the brand.
- **Validated Evidence Spans (1):** "Their after sales support is abysmal and their support is unprofessional and rude and manipulative" [31:129] (FRICTION)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 10. EV-010 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** Too good... very relaxing
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 0.85 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`NO_REPEAT_INFORMATION`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"POSITIVE","serviceCategory":"SALON_SPA","frictionCategory":"NONE_OR_PRAISE"}]
- **AI Explanation:** The feedback expresses direct positive sentiment ('Too good... very relaxing'), which is indicative of a salon or spa service experience typically booked on Urban Company.
- **Validated Evidence Spans (1):** "Too good... very relaxing" [0:25] (PRAISE)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 11. EV-011 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** Got an electrician [PARTNER_NAME_REDACTED] some fan work...Job provided by Uraban Company of swift and smooth ..
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`NO_REPEAT_INFORMATION`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"POSITIVE","serviceCategory":"REPAIR_MAINTENANCE","frictionCategory":"NONE_OR_PRAISE"}]
- **AI Explanation:** The customer explicitly mentions Urban Company as the provider for an electrical job and praises the service as swift and smooth.
- **Validated Evidence Spans (1):** "Job provided by Uraban Company of swift and smooth .." [59:112] (PRAISE)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 12. EV-012 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** The service was not satisfactory. If I wanted to mop the floor with water and chemicals I could have hired 2 maids they could have done the same job in less than half the amount I paid to you guys. Sheer waste of money. I don't recommend getting this done if you want a post renovation cleaning.
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`EXPLICIT_NON_RETURN_REPORTED`, Tags=[{"journeyStage":"FULFILLMENT_DELIVERY","aspectSentiment":"NEGATIVE","serviceCategory":"HOME_CLEANING","frictionCategory":"SERVICE_QUALITY"},{"journeyStage":"POST_SERVICE","aspectSentiment":"NEGATIVE","serviceCategory":"HOME_CLEANING","frictionCategory":"PRICING_SURCHARGES"}]
- **AI Explanation:** The customer directly expresses dissatisfaction with a post-renovation cleaning service provided by Urban Company ('amount I paid to you guys'), highlighting poor service quality relative to the price paid and explicitly stating they do not recommend it.
- **Validated Evidence Spans (3):** "The service was not satisfactory." [0:33] (FRICTION); "Sheer waste of money." [198:219] (FRICTION); "I don't recommend getting this done if you want a post renovation cleaning." [220:295] (NON_RETURN_REPORTED)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

### 13. EV-013 (APP_STORE) — Status: `PENDING_REVIEW`
- **Excerpt:** I had over 700 balance in my wallet and there was no intimation that my balance was about to expire. These are just methods to make money out of customers. Otherwise you keep sending marketing messages - but a gentle reminder that the balance is expiring cannot be done? Absolutely disappointing!
- **AI Model / Source:** `gemini-3.5-flash-lite` (`AI_CANDIDATE`) | **Confidence:** 1 | **Uncertainty:** `NONE`
- **AI Proposed Labels:** Relationship=`CONFIRMED_UC_CUSTOMER`, Repeat=`NO_REPEAT_INFORMATION`, Tags=[{"journeyStage":"POST_SERVICE","aspectSentiment":"NEGATIVE","serviceCategory":"OTHER_OR_UNSPECIFIED","frictionCategory":"PRICING_SURCHARGES"}]
- **AI Explanation:** The customer is complaining about wallet balance expiration without prior intimation, reflecting a negative experience regarding platform policies and communication.
- **Validated Evidence Spans (4):** "I had over 700 balance in my wallet and there was no intimation that my balance was about to expire." [0:100] (FRICTION); "These are just methods to make money out of customers." [101:155] (FRICTION); "Otherwise you keep sending marketing messages - but a gentle reminder that the balance is expiring cannot be done?" [156:270] (FRICTION); "Absolutely disappointing!" [271:296] (FRICTION)
- **Review Decision:** [ ] 1. Correct  [ ] 2. Partially correct  [ ] 3. Incorrect  [ ] 4. Insufficient evidence

## 2. Golden Set Annotation Tasks
- Independently annotate the 13 records in `docs/research/phase-4/GOLDEN_SET_ANNOTATION_QUEUE.csv` using `GOLDEN_SET_ANNOTATION_GUIDE.md` (do NOT copy AI predictions).

## 3. Questions Requiring Primary Research & 5–6 Interview Targets
- Recruit & interview 5–6 genuine `>= 90`-day customers (2 repeaters, 2 non-repeaters, 1–2 switchers) using `INTERVIEW_RECRUITMENT_PACK.md`.
- Establish whether a subsequent household need arose in the 90-day window before classifying non-repeaters.

## 4. Decisions Waiting for Interviews
- Selecting 1 validated problem from H1 / H2 / H3.
- Selecting and building the smallest testable zero-discount MVP.
