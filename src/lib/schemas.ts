import { z } from "zod";

export const SourceTypeEnum = z.enum([
  "PLAY_STORE",
  "APP_STORE",
  "REDDIT",
  "TWITTER_X",
  "CUSTOMER_SUPPORT",
  "USER_INTERVIEW",
  "MANUAL_ENTRY",
  "YOUTUBE_COMMENTS",
]);

export const CollectionMethodEnum = z.enum([
  "MANUAL_ENTRY",
  "CSV_IMPORT",
  "API_YOUTUBE",
  "PUBLIC_FEEDBACK",
]);

export const ProvenanceStatusEnum = z.enum([
  "VERIFIED_PUBLIC",
  "UNVERIFIED_PUBLIC_CANDIDATE",
  "RECONSTRUCTED_EXAMPLE",
  "SYNTHETIC_FIXTURE",
  "SYNTHETIC_TEST_FIXTURE",
  "INTERVIEW_EVIDENCE",
  "GENUINE_INTERVIEW_NOTE",
]);

export const VerificationStatusEnum = z.enum([
  "VERIFIED",
  "UNVERIFIED_CANDIDATE",
  "FAILED_BOT_CHALLENGE",
  "FAILED_HTTP_ERROR",
  "FAILED_CONTENT_MISMATCH",
  "NOT_APPLICABLE",
]);

export const ConcordanceOutcomeEnum = z.enum([
  "EXACT_MATCH",
  "PARTIAL_MATCH",
  "PARAPHRASE",
  "MISMATCH",
  "INACCESSIBLE",
  "NOT_FOUND",
]);

export const LabelProvenanceEnum = z.enum([
  "PROGRAMMATIC_SEEDED",
  "HUMAN_VERIFIED",
]);

export const LifecycleStageEnum = z.enum([
  "DISCOVERY_SETUP",
  "EARLY_HABIT",
  "MID_TENURE",
  "ANNIVERSARY_CONTINUITY",
  "UNSPECIFIED_OR_AMBIGUOUS",
]);

export const ContinuationOutcomeEnum = z.enum([
  "CONTINUING_ACTIVE",
  "REDUCED_AMOUNT",
  "PAUSED",
  "STOPPED_CANCELLED",
  "RESUMED",
  "LAPSED_PAYMENT_FAILED",
  "UNKNOWN_UNSUPPORTED",
  // Legacy aliases for backward compatibility
  "ACTIVE_CONTINUING",
  "CANCELLED_STOPPED",
  "UNSUPPORTED_OR_UNKNOWN",
]);

export const VerbatimEvidenceSpanSchema = z.object({
  field: z.string().describe("The attribute or tag being evidenced, e.g. 'concern', 'trigger', 'unmetNeed'"),
  tag: z.string().describe("The classified tag name"),
  quote: z.string().describe("Exact substring from the original text supporting this classification"),
});

export const ExplicitAttributesSchema = z.object({
  cityTier: z.string().optional().describe("Tier 1, 2, 3 or rural only if explicitly stated in text"),
  employment: z.string().optional().describe("Salaried, student, self-employed only if explicitly stated"),
  bank: z.string().optional().describe("Bank name only if explicitly stated"),
  approxAgeGroup: z.string().optional().describe("Age bracket only if explicitly stated"),
  investmentAmount: z.string().optional().describe("Explicit SIP instalment amount if mentioned"),
}).catchall(z.string().optional());

export const EvidenceTypeEnum = z.enum([
  "FIRST_PERSON_EXPERIENCE",
  "REPORTED_EXPERIENCE",
  "GENERAL_OPINION",
  "QUESTION_HELP_REQUEST",
  "SPECULATION",
  "PRODUCT_COMPLAINT",
  "CONTRADICTORY_COUNTERVAILING",
  "IRRELEVANT_CONTENT",
  "DUPLICATE_CONTENT",
]);

export const AnalysisDecisionEnum = z.enum([
  "INCLUDE_AS_SUPPORTING_EVIDENCE",
  "INCLUDE_AS_COUNTER_EVIDENCE",
  "INCLUDE_AS_CONTEXT",
  "EXCLUDE_AS_IRRELEVANT",
  "FLAG_AS_DUPLICATE",
  "REQUIRE_HUMAN_REVIEW",
]);

export const CounterEvidenceDirectionEnum = z.enum([
  "SUPPORTS_HYPOTHESIS",
  "CONTRADICTS_HYPOTHESIS",
  "NEUTRAL_OR_UNRELATED",
]);

export const ClassificationOutputSchema = z.object({
  lifecycleStage: LifecycleStageEnum.describe(
    "The SIP lifecycle stage explicitly grounded in the customer's stated timeline: DISCOVERY_SETUP (Day 0 KYC/mandate), EARLY_HABIT (Months 1-3), MID_TENURE (Months 4-11), ANNIVERSARY_CONTINUITY (Month 12+), or UNSPECIFIED_OR_AMBIGUOUS if tenure cannot be determined."
  ),
  triggers: z.array(z.string()).describe("Catalysts that prompted the user's action or friction (e.g. salary delay, market dip, mandate failure)"),
  investorMotivations: z.array(z.string()).describe("Why the investor started their SIP (e.g. wealth creation, tax saving, disciplined habit)"),
  expectations: z.array(z.string()).describe("What the investor expected from Groww/SIP (e.g. guaranteed returns, seamless autopay, instant withdrawal)"),
  behaviors: z.array(z.string()).describe("Concrete completed actions taken (e.g. paused SIP, cancelled bank mandate in UPI app). Inquiries or contemplated actions must NOT be tagged here."),
  statedIntentions: z.array(z.string()).default([]).describe("Contemplated future actions, inquiries, or hypothetical intentions (e.g. 'thinking of pausing', 'planning to take a break', 'inquiring about best dates'). Must NOT be confused with confirmed behaviors."),
  concerns: z.array(z.string()).describe("Stated anxieties or pain points (e.g. negative portfolio returns, auto-debit charge penalty, lock-in confusion)"),
  workarounds: z.array(z.string()).describe("Actions taken by user to bypass an issue (e.g. manual UPI payment instead of autopay, staggered SIP dates)"),
  unmetNeeds: z.array(z.string()).default([]).describe("Potential unmet product or operational needs explicitly surfaced by the user"),
  continuationOutcome: ContinuationOutcomeEnum.describe("Explicit continuation, reduction, pause, stopping, or resumption outcomes, or UNKNOWN_UNSUPPORTED"),
  explicitlyStatedAttributes: ExplicitAttributesSchema.describe("Strictly explicit user attributes. Do NOT infer or guess demographic traits."),
  verbatimEvidenceSpans: z.array(VerbatimEvidenceSpanSchema).describe("Exact verbatim substrings quoted from the original text that prove the tags"),
  confidenceScore: z.number().min(0).max(1).describe("Model confidence score between 0.0 and 1.0"),
  uncertaintyFlag: z.string().optional().describe("Flags such as INSUFFICIENT_EVIDENCE, CONTRADICTORY_EVIDENCE, AMBIGUOUS_TIMELINE, or NONE"),
  counterEvidenceNotes: z.string().optional().describe("Direct statements in text that challenge standard PM assumptions (e.g. autopay worked fine, but user stopped for personal reasons)"),
  aiReasoning: z.string().optional().describe("Brief chain of thought explaining how quotes map to the tags"),
  // Critical evidence evaluation fields
  evidenceType: EvidenceTypeEnum.default("FIRST_PERSON_EXPERIENCE").describe(
    "Distinguishes first-person accounts, hearsay/reported experiences, general opinions, queries/help requests, complaints, counter-evidence, or irrelevant posts."
  ),
  analysisDecision: AnalysisDecisionEnum.default("INCLUDE_AS_SUPPORTING_EVIDENCE").describe(
    "Transparent analytical decision: INCLUDE_AS_SUPPORTING_EVIDENCE, INCLUDE_AS_COUNTER_EVIDENCE, INCLUDE_AS_CONTEXT, EXCLUDE_AS_IRRELEVANT, FLAG_AS_DUPLICATE, or REQUIRE_HUMAN_REVIEW."
  ),
  isRelevant: z.boolean().default(true).describe(
    "Whether the record relates to first-time SIP investor decisions or preventable interruptions during the first 12 months."
  ),
  supportedClaims: z.array(z.string()).default([]).describe(
    "Claims directly and verbatim supported by text without speculative leaps."
  ),
  inferredOrUnsupportedClaims: z.array(z.string()).default([]).describe(
    "Unconfirmed inferences or claims that cannot be proven directly from the text."
  ),
  counterEvidenceDirection: CounterEvidenceDirectionEnum.default("NEUTRAL_OR_UNRELATED").describe(
    "Direction regarding candidate hypothesis: SUPPORTS_HYPOTHESIS, CONTRADICTS_HYPOTHESIS, or NEUTRAL_OR_UNRELATED."
  ),
  abstentionReason: z.string().optional().describe(
    "If confidence is low or classification cannot be justified, explicit reason for model abstention."
  ),
});

export const ManualEntrySchema = z.object({
  originalText: z.string().min(10, "Feedback text must be at least 10 characters long"),
  sourceType: SourceTypeEnum,
  collectionMethod: CollectionMethodEnum.optional().default("MANUAL_ENTRY"),
  sourceUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  authorPseudonym: z.string().optional(),
  publicationDate: z.string().optional(),
  collectionDate: z.string().optional(),
  metadataJson: z.string().optional(),
  isDemo: z.boolean().optional().default(false),
  provenanceStatus: ProvenanceStatusEnum.optional().default("RECONSTRUCTED_EXAMPLE"),
  isUnverified: z.boolean().optional().default(true),
});

export const RecordUpdateSchema = z.object({
  originalText: z.string().min(10).optional(),
  sourceType: SourceTypeEnum.optional(),
  sourceUrl: z.string().url().optional().or(z.literal("")),
  authorPseudonym: z.string().optional(),
  publicationDate: z.string().optional().nullable(),
  isFlaggedIrrelevant: z.boolean().optional(),
  irrelevantReason: z.string().optional().nullable(),
  provenanceStatus: ProvenanceStatusEnum.optional(),
  isUnverified: z.boolean().optional(),
  isExcludedFromAnalysis: z.boolean().optional(),
  exclusionReason: z.string().optional().nullable(),
  excludedBy: z.string().optional().nullable(),
  concordanceOutcome: ConcordanceOutcomeEnum.optional().nullable(),
  concordanceNotes: z.string().optional().nullable(),
  correctedExcerpt: z.string().optional().nullable(),
  originalExcerpt: z.string().optional().nullable(),
});

export const RecordExclusionSchema = z.object({
  isExcluded: z.boolean(),
  exclusionReason: z.string().min(5, "Reason for exclusion is required (min 5 chars)"),
  excludedBy: z.string().min(2, "Reviewer name/ID is required"),
});

export const ConcordanceAuditSchema = z.object({
  concordanceOutcome: ConcordanceOutcomeEnum,
  concordanceNotes: z.string().min(5, "Concordance audit notes are required"),
  concordanceAuditedBy: z.string().min(2, "Auditor name is required"),
  correctedExcerpt: z.string().optional(),
  originalExcerpt: z.string().optional(),
});

export const ResearcherVerificationSchema = z.object({
  isVerified: z.boolean(),
  notes: z.string().min(5, "Researcher verification notes required (e.g. verified live excerpt)"),
  verifiedBy: z.string().min(2, "Researcher name/role required"),
  observedTitle: z.string().optional(),
  observedAuthor: z.string().optional(),
  observedExcerpt: z.string().optional(),
});

export const HumanCorrectionSchema = z.object({
  classificationId: z.string(),
  fieldName: z.string(),
  originalAiValue: z.string(),
  correctedValue: z.string(),
  correctionRationale: z.string().min(5, "Please provide a brief rationale for the correction"),
  correctedBy: z.string().optional().default("Growth PM Reviewer"),
  isTestFixture: z.boolean().optional().default(false),
});

export const GoldenRecordInputSchema = z.object({
  recordId: z.string(),
  benchmarkLifecycleStage: LifecycleStageEnum,
  benchmarkTriggers: z.array(z.string()).default([]),
  benchmarkConcerns: z.array(z.string()).default([]),
  benchmarkContinuationOutcome: ContinuationOutcomeEnum,
  benchmarkAttributes: z.record(z.string()).default({}),
  benchmarkUnmetNeeds: z.array(z.string()).default([]),
  benchmarkNotes: z.string().optional(),
  annotatorId: z.string().default("Lead Growth PM"),
  isGenuine: z.boolean().default(true),
  labelProvenance: LabelProvenanceEnum.optional().default("PROGRAMMATIC_SEEDED"),
});

export const OpportunitySchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  hypothesis: z.string().min(15, "Hypothesis must describe the expected impact on 12-month retention"),
  targetLifecycleStage: LifecycleStageEnum,
  primaryGrowthLever: z.enum([
    "ACTIVATION",
    "RETENTION",
    "HABIT_FORMATION",
    "RESURRECTION",
    "FRICTION_REDUCTION",
  ]),
  evidenceCount: z.number().int().min(0).default(0),
  evidenceStrength: z.number().min(1).max(5).default(3),
  segmentReach: z.number().min(1).max(5).default(3),
  implementationFeasibility: z.number().min(1).max(5).default(3),
  counterEvidenceRisk: z.number().min(0).max(1).default(0.1),
  effortScore: z.number().min(1).max(5).default(2),
  scoringRationale: z.string().optional(),
  counterEvidenceNotes: z.string().optional(),
  status: z.enum(["BACKLOG", "HYPOTHESIS", "EXPERIMENT_READY", "IN_VALIDATION"]).default("HYPOTHESIS"),
});

export const ScoringWeightsSchema = z.object({
  evidenceWeight: z.number().min(0).max(1).default(0.35),
  reachWeight: z.number().min(0).max(1).default(0.30),
  feasibilityWeight: z.number().min(0).max(1).default(0.20),
  counterEvidenceWeight: z.number().min(0).max(1).default(0.15),
});
