# Golden Set Annotation Guide — Urban Company Consumer Growth

**Target:** ~15–20 genuinely human-annotated records (currently 13 eligible `VERIFIED_PUBLIC` records queued in `GOLDEN_SET_ANNOTATION_QUEUE.csv`, plus 5–6 upcoming `GENUINE_INTERVIEW_NOTE` records).
**Rule:** Never convert AI predictions into ground truth. Human annotators must read the `exact_excerpt` independently and fill in the blank human label columns.

## Annotation Fields
1. **`human_annotator_name` & `annotation_date`:** Actual researcher name and ISO date (`YYYY-MM-DD`). Do **not** fabricate a second annotator or compute kappa without a genuine second reviewer.
2. **`human_experience_domain`:**
   - `SERVICE_EXPERIENCE` (actual service execution, quality, diagnosis, warranty)
   - `APP_EXPERIENCE` (chatbot, booking cancellation, policy, wallet, UI)
   - `PRODUCT_AFTER_SALES` (physical product purchase support)
3. **`human_service_category`:** `AC_APPLIANCE`, `HOME_CLEANING`, `SALON_SPA`, `REPAIR_MAINTENANCE`, `MULTI_CATEGORY`, `OTHER_OR_UNSPECIFIED`.
4. **`human_friction_category`:** `SERVICE_QUALITY`, `PRICING_SURCHARGES`, `TIMING_DELAYS`, `PROFESSIONAL_CONDUCT`, `APP_UX`, `WARRANTY_SUPPORT`, `NONE_OR_PRAISE`, `OTHER_UNCATEGORIZED`.
5. **`human_aspect_sentiment`:** `POSITIVE`, `NEGATIVE`, `NEUTRAL`, `MIXED`.
6. **`human_relationship_type`:** `CONFIRMED_UC_CUSTOMER`, `UC_SERVICE_EXPERIENCE_REPORTED`, `UC_APP_OR_BRAND_MENTION_ONLY`, `UNCLEAR_RELATIONSHIP`.
7. **`human_repeat_behavior`:** `REPEAT_BOOKING_EXPLICITLY_REPORTED`, `EXPLICIT_NON_RETURN_REPORTED`, `ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED`, `NO_REPEAT_INFORMATION`, `AMBIGUOUS_BEHAVIOR`. *(Never infer repeat/churn from sentiment alone!)*
8. **`human_evidence_span_quote`:** Copy the exact character-for-character substring from `exact_excerpt` that justifies the label.
9. **`human_uncertainty` & `annotation_rationale`:** Note ambiguity, missing category/timeline, and reasoning.
