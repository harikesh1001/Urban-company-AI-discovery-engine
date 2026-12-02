// Urban Company Consumer Growth AI Discovery Engine — Domain Type Definitions

export type SourceKey =
  | "GOOGLE_PLAY"
  | "APP_STORE"
  | "REDDIT"
  | "TWITTER_X"
  | "DISCOVERY_INTERVIEW"
  | "MVP_USABILITY_TEST"
  | "SYNTHETIC_HARNESS"
  | "OTHER";

export type DomainScope =
  | "URBAN_COMPANY_SPECIFIC"
  | "BROADER_HOME_SERVICES_CONTEXT"
  | "OUT_OF_SCOPE";

export type ProvenanceTier =
  | "VERIFIED_PUBLIC"
  | "UNVERIFIED_PUBLIC_CANDIDATE"
  | "GENUINE_INTERVIEW_NOTE"
  | "RECONSTRUCTED_EXAMPLE"
  | "SYNTHETIC_TEST_FIXTURE";

export type ResearcherVerificationStatus =
  | "UNREVIEWED"
  | "VERIFIED_BY_RESEARCHER"
  | "REJECTED_OFF_SCOPE"
  | "RESTRICTED_INSUFFICIENT_CONTEXT"
  | "NOT_APPLICABLE";

export type OccurrenceVerificationStatus =
  | "VERIFIED"
  | "UNVERIFIED_CANDIDATE"
  | "FAILED_BOT_CHALLENGE"
  | "FAILED_HTTP_ERROR"
  | "FAILED_CONTENT_MISMATCH"
  | "NOT_APPLICABLE";

export type CustomerRelationshipType =
  | "CONFIRMED_UC_CUSTOMER"
  | "UC_APP_OR_BRAND_MENTION_ONLY"
  | "UC_SERVICE_EXPERIENCE_REPORTED"
  | "GENERAL_HOME_SERVICES_EXPERIENCE"
  | "COMPETITOR_OR_LOCAL_PROVIDER_EXPERIENCE"
  | "SERVICE_PROFESSIONAL_OR_PARTNER_EXPERIENCE"
  | "UNCLEAR_RELATIONSHIP";

export type ReportedRepeatBehavior =
  | "REPEAT_BOOKING_EXPLICITLY_REPORTED"
  | "EXPLICIT_NON_RETURN_REPORTED"
  | "ALTERNATIVE_PROVIDER_EXPLICITLY_REPORTED"
  | "SUBSEQUENT_NEED_REPORTED_PROVIDER_UNKNOWN"
  | "NO_SUBSEQUENT_NEED_REPORTED"
  | "NO_REPEAT_INFORMATION"
  | "AMBIGUOUS_BEHAVIOR";

export type ServiceCategory =
  | "AC_APPLIANCE"
  | "HOME_CLEANING"
  | "SALON_SPA"
  | "REPAIR_MAINTENANCE"
  | "MULTI_CATEGORY"
  | "OTHER_OR_UNSPECIFIED";

export type JourneyStage =
  | "DISCOVERY"
  | "PRE_BOOKING"
  | "FULFILLMENT_DELIVERY"
  | "POST_SERVICE"
  | "REBOOKING_INTENT"
  | "UNSPECIFIED_OR_AMBIGUOUS";

export type FrictionCategory =
  | "SERVICE_QUALITY"
  | "PRICING_SURCHARGES"
  | "TIMING_DELAYS"
  | "PROFESSIONAL_CONDUCT"
  | "APP_UX"
  | "WARRANTY_SUPPORT"
  | "NONE_OR_PRAISE"
  | "OTHER_UNCATEGORIZED";

export type AspectSentiment =
  | "POSITIVE"
  | "NEGATIVE"
  | "NEUTRAL"
  | "MIXED"
  | "NOT_EXPRESSED"
  | "UNCLEAR";

export type EpistemicClaimBasis =
  | "DIRECT_OBSERVATION"
  | "AI_INTERPRETATION"
  | "RESEARCHER_INTERPRETATION"
  | "HYPOTHESIS"
  | "UNKNOWN";

export type ClassificationSource = "AI_CANDIDATE" | "DETERMINISTIC_FALLBACK";

export type PrimaryResearchType = "DISCOVERY_INTERVIEW" | "MVP_USABILITY_TEST";

export type ConcordanceOutcome =
  | "EXACT_MATCH"
  | "PARTIAL_MATCH"
  | "PARAPHRASE"
  | "MISMATCH"
  | "INACCESSIBLE"
  | "NOT_FOUND";

export interface AspectTagDto {
  serviceCategory: ServiceCategory;
  journeyStage: JourneyStage;
  frictionCategory: FrictionCategory;
  aspectSentiment: AspectSentiment;
  decisionFactor?: string;
  workaround?: string;
}

export interface EvidenceSpanDto {
  id: string;
  sourceRecordId: string;
  startOffset: number;
  endOffset: number;
  exactText: string;
  spanType: string;
  spanIntegrityStatus: "VERBATIM_MATCHED" | "OFFSET_MISMATCH_REJECTED";
  claimSupportAuditStatus: "UNAUDITED" | "HUMAN_SUPPORTED" | "OVERSTATED_INFERENCE" | "UNRELATED_QUOTE";
}

export interface SourceOccurrenceDto {
  id: string;
  sourceRecordId: string;
  sourceKey: string;
  sourceName: string;
  sourceUrl: string | null;
  externalRecordId: string | null;
  authorPseudonym: string | null;
  publishedAt: string | null;
  publicationDateStatus: "EXACT_TIMESTAMP" | "DATE_ONLY" | "UNKNOWN_DATE";
  collectedAt: string;
  verificationStatus: OccurrenceVerificationStatus;
  verificationMethod: string;
}

export interface AIClassificationDto {
  id: string;
  sourceRecordId: string;
  classificationVersion: string;
  classificationSource: ClassificationSource;
  modelIdentifier: string;
  customerRelationshipType: CustomerRelationshipType;
  reportedRepeatBehavior: ReportedRepeatBehavior;
  epistemicClaimBasis: EpistemicClaimBasis;
  aspectTags: AspectTagDto[];
  confidenceScore: number | null;
  uncertaintyFlag: string;
  reviewStatus: "UNREVIEWED_CANDIDATE" | "REQUIRES_HUMAN_REVIEW" | "HUMAN_APPROVED" | "HUMAN_REVISED" | "REJECTED";
}

export interface SourceRecordDto {
  id: string;
  contentHash: string;
  sanitizedContent: string;
  normalizedEnglishText: string | null;
  isDuplicate: boolean;
  domainScope: DomainScope;
  provenanceTier: ProvenanceTier;
  researcherVerificationStatus: ResearcherVerificationStatus;
  language: string;
  primaryResearchType: PrimaryResearchType | null;
  occurrences: SourceOccurrenceDto[];
  evidenceSpans: EvidenceSpanDto[];
  latestClassification: AIClassificationDto | null;
}

export interface ExactOccurrenceCitationDto {
  evidenceSpanId: string;
  sourceOccurrenceId: string;
  platform: string;
  sourceUrl: string | null;
  exactQuote: string;
  evidenceDirection: string;
  claimSupportVerified: boolean;
}
