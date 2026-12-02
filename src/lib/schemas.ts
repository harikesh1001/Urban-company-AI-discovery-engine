import { z } from "zod";

export const SourceKeyEnum = z.enum([
  "GOOGLE_PLAY",
  "APP_STORE",
  "REDDIT",
  "TWITTER_X",
  "CONSUMER_FORUM",
  "YOUTUBE_COMMENTS",
  "DISCOVERY_INTERVIEW",
  "MVP_USABILITY_TEST",
  "SYNTHETIC_HARNESS",
  "OTHER",
]);

export const DomainScopeEnum = z.enum([
  "URBAN_COMPANY_SPECIFIC",
  "BROADER_HOME_SERVICES_CONTEXT",
  "OUT_OF_SCOPE",
]);

export const ProvenanceTierEnum = z.enum([
  "VERIFIED_PUBLIC",
  "UNVERIFIED_PUBLIC_CANDIDATE",
  "GENUINE_INTERVIEW_NOTE",
  "RECONSTRUCTED_EXAMPLE",
  "SYNTHETIC_TEST_FIXTURE",
]);

export const CustomerRelationshipTypeEnum = z.enum([
  "CONFIRMED_UC_CUSTOMER",
  "UC_APP_OR_BRAND_MENTION_ONLY",
  "UC_SERVICE_EXPERIENCE_REPORTED",
  "GENERAL_HOME_SERVICES_EXPERIENCE",
  "COMPETITOR_OR_LOCAL_PROVIDER_EXPERIENCE",
  "SERVICE_PROFESSIONAL_OR_PARTNER_EXPERIENCE",
  "UNCLEAR_RELATIONSHIP",
]);

export const ReportedRepeatBehaviorEnum = z.enum([
  "REPEAT_BOOKING_EXPLICITLY_REPORTED",
  "EXPLICIT_NON_RETURN_REPORTED",
  "ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED",
  "SUBSEQUENT_NEED_REPORTED_PROVIDER_UNKNOWN",
  "NO_SUBSEQUENT_NEED_REPORTED",
  "NO_REPEAT_INFORMATION",
  "AMBIGUOUS_BEHAVIOR",
]);

export const ServiceCategoryEnum = z.enum([
  "AC_APPLIANCE",
  "HOME_CLEANING",
  "SALON_SPA",
  "REPAIR_MAINTENANCE",
  "MULTI_CATEGORY",
  "OTHER_OR_UNSPECIFIED",
]);

export const JourneyStageEnum = z.enum([
  "DISCOVERY",
  "PRE_BOOKING",
  "FULFILLMENT_DELIVERY",
  "POST_SERVICE",
  "REBOOKING_INTENT",
  "UNSPECIFIED_OR_AMBIGUOUS",
]);

export const FrictionCategoryEnum = z.enum([
  "SERVICE_QUALITY",
  "PRICING_SURCHARGES",
  "TIMING_DELAYS",
  "PROFESSIONAL_CONDUCT",
  "APP_UX",
  "WARRANTY_SUPPORT",
  "NONE_OR_PRAISE",
  "OTHER_UNCATEGORIZED",
]);

export const AspectSentimentEnum = z.enum([
  "POSITIVE",
  "NEGATIVE",
  "NEUTRAL",
  "MIXED",
  "NOT_EXPRESSED",
  "UNCLEAR",
]);

export const EpistemicClaimBasisEnum = z.enum([
  "DIRECT_OBSERVATION",
  "AI_INTERPRETATION",
  "RESEARCHER_INTERPRETATION",
  "HYPOTHESIS",
  "UNKNOWN",
]);

export const AspectTagSchema = z.object({
  serviceCategory: ServiceCategoryEnum,
  journeyStage: JourneyStageEnum,
  frictionCategory: FrictionCategoryEnum,
  aspectSentiment: AspectSentimentEnum,
  decisionFactor: z.string().optional(),
  workaround: z.string().optional(),
});

export const VerbatimEvidenceSpanSchema = z.object({
  exactText: z.string().min(3),
  spanType: z.enum([
    "FRICTION",
    "PRAISE",
    "REPEAT_REPORTED",
    "NON_RETURN_REPORTED",
    "ALTERNATIVE_PROVIDER",
    "WORKAROUND",
    "UNMET_NEED",
    "COUNTEREVIDENCE_CONTEXT",
  ]),
});

export const ClassificationOutputSchema = z.object({
  domainScope: DomainScopeEnum,
  customerRelationshipType: CustomerRelationshipTypeEnum,
  reportedRepeatBehavior: ReportedRepeatBehaviorEnum,
  epistemicClaimBasis: EpistemicClaimBasisEnum,
  aspectTags: z.array(AspectTagSchema).min(1),
  evidenceSpans: z.array(VerbatimEvidenceSpanSchema),
  uncertaintyFlag: z
    .enum(["NONE", "INSUFFICIENT_EVIDENCE", "CONTRADICTORY_EVIDENCE", "AMBIGUOUS_TIMELINE", "FALLBACK_DEGRADED"])
    .default("NONE"),
  confidenceScore: z.number().min(0).max(1).nullable(),
  explanation: z.string().min(3),
});

export type ClassificationOutput = z.infer<typeof ClassificationOutputSchema>;

export const ManualFeedbackInputSchema = z.object({
  rawContent: z.string().min(15, "Feedback text must contain at least 15 characters."),
  sourceKey: SourceKeyEnum,
  sourceUrl: z
    .string()
    .url("Must be a valid URL")
    .optional()
    .or(z.literal("")),
  externalRecordId: z.string().optional(),
  publishedAt: z.string().optional(),
  accessedAt: z.string().optional(),
  contextNote: z.string().max(1000).optional(),
  manuallyInspected: z.boolean().optional(),
  provenanceTier: ProvenanceTierEnum.optional(),
  authorHandle: z.string().optional(),
  domainScopeHint: DomainScopeEnum.optional(),
  primaryResearchType: z.enum(["DISCOVERY_INTERVIEW", "MVP_USABILITY_TEST"]).optional(),
});
