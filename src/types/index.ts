// SIP Continuity Intelligence - Type Definitions

export type SourceType =
  | 'PLAY_STORE'
  | 'APP_STORE'
  | 'REDDIT'
  | 'TWITTER_X'
  | 'CUSTOMER_SUPPORT'
  | 'USER_INTERVIEW'
  | 'MANUAL_ENTRY'
  | 'YOUTUBE_COMMENTS';

export type CollectionMethod =
  | 'MANUAL_ENTRY'
  | 'CSV_IMPORT'
  | 'API_YOUTUBE'
  | 'PUBLIC_FEEDBACK';

export type ProvenanceStatus =
  | 'VERIFIED_PUBLIC'
  | 'UNVERIFIED_PUBLIC_CANDIDATE'
  | 'RECONSTRUCTED_EXAMPLE'
  | 'SYNTHETIC_FIXTURE'
  | 'SYNTHETIC_TEST_FIXTURE'
  | 'INTERVIEW_EVIDENCE'
  | 'GENUINE_INTERVIEW_NOTE';

export type VerificationStatus =
  | 'VERIFIED'
  | 'UNVERIFIED_CANDIDATE'
  | 'FAILED_BOT_CHALLENGE'
  | 'FAILED_HTTP_ERROR'
  | 'FAILED_CONTENT_MISMATCH'
  | 'NOT_APPLICABLE';

export type VerificationMethod =
  | 'AUTOMATED_FETCH'
  | 'RESEARCHER_CONFIRMED'
  | 'UNVERIFIED'
  | 'RECORD_METADATA';

export type ConcordanceOutcome =
  | 'EXACT_MATCH'
  | 'PARTIAL_MATCH'
  | 'PARAPHRASE'
  | 'MISMATCH'
  | 'INACCESSIBLE'
  | 'NOT_FOUND';

export type LabelProvenance =
  | 'PROGRAMMATIC_SEEDED'
  | 'HUMAN_VERIFIED';

export type LifecycleStage =
  | 'DISCOVERY_SETUP'          // Day 0: KYC, bank mandate, 1st instalment setup
  | 'EARLY_HABIT'              // Months 1-3: First recurring debits, early volatility
  | 'MID_TENURE'                // Months 4-11: Routine payments, market drawdowns, liquidity
  | 'ANNIVERSARY_CONTINUITY'   // Month 12+: Target retention milestone, mandate expiry
  | 'UNSPECIFIED_OR_AMBIGUOUS';// Cannot be determined from explicit text

export type ContinuationOutcome =
  | 'CONTINUING_ACTIVE'
  | 'REDUCED_AMOUNT'
  | 'PAUSED'
  | 'STOPPED_CANCELLED'
  | 'RESUMED'
  | 'LAPSED_PAYMENT_FAILED'
  | 'UNKNOWN_UNSUPPORTED';

export type ReviewStatus = 'PENDING' | 'VERIFIED' | 'OVERRIDDEN';

export type GrowthLever =
  | 'ACTIVATION'
  | 'RETENTION'
  | 'HABIT_FORMATION'
  | 'RESURRECTION'
  | 'FRICTION_REDUCTION';

export type OpportunityStatus =
  | 'BACKLOG'
  | 'HYPOTHESIS'
  | 'EXPERIMENT_READY'
  | 'IN_VALIDATION';

export interface VerbatimEvidenceSpan {
  field: string;
  tag: string;
  quote: string;
}

export interface ExplicitAttributes {
  cityTier?: string;
  employment?: string;
  bank?: string;
  approxAgeGroup?: string;
  investmentAmount?: string;
  [key: string]: string | undefined;
}

export type EvidenceType =
  | 'FIRST_PERSON_EXPERIENCE'
  | 'REPORTED_EXPERIENCE'
  | 'GENERAL_OPINION'
  | 'QUESTION_HELP_REQUEST'
  | 'SPECULATION'
  | 'PRODUCT_COMPLAINT'
  | 'CONTRADICTORY_COUNTERVAILING'
  | 'IRRELEVANT_CONTENT'
  | 'DUPLICATE_CONTENT';

export type AnalysisDecision =
  | 'INCLUDE_AS_SUPPORTING_EVIDENCE'
  | 'INCLUDE_AS_COUNTER_EVIDENCE'
  | 'INCLUDE_AS_CONTEXT'
  | 'EXCLUDE_AS_IRRELEVANT'
  | 'FLAG_AS_DUPLICATE'
  | 'REQUIRE_HUMAN_REVIEW';

export type CounterEvidenceDirection =
  | 'SUPPORTS_HYPOTHESIS'
  | 'CONTRADICTS_HYPOTHESIS'
  | 'NEUTRAL_OR_UNRELATED';

export interface ClassificationResult {
  lifecycleStage: LifecycleStage;
  triggers: string[];
  investorMotivations: string[];
  expectations: string[];
  behaviors: string[];
  statedIntentions?: string[];
  concerns: string[];
  workarounds: string[];
  unmetNeeds: string[];
  continuationOutcome: ContinuationOutcome;
  explicitlyStatedAttributes: ExplicitAttributes;
  verbatimEvidenceSpans: VerbatimEvidenceSpan[];
  confidenceScore: number;
  uncertaintyFlag?: string;
  counterEvidenceNotes?: string;
  aiReasoning?: string;
  // Critical evidence assessment fields
  evidenceType?: EvidenceType;
  analysisDecision?: AnalysisDecision;
  isRelevant?: boolean;
  supportedClaims?: string[];
  inferredOrUnsupportedClaims?: string[];
  counterEvidenceDirection?: CounterEvidenceDirection;
  abstentionReason?: string;
}

export interface FeedbackRecordDto {
  id: string;
  originalText: string;
  sourceUrl?: string | null;
  sourceType: SourceType;
  collectionMethod: CollectionMethod;
  authorPseudonym?: string | null;
  publicationDate?: string | null;
  collectionDate: string;
  metadataJson?: string | null;
  contentHash: string;
  isDuplicate: boolean;
  duplicateOfId?: string | null;
  isFlaggedIrrelevant: boolean;
  irrelevantReason?: string | null;
  isDemo: boolean;
  provenanceStatus: ProvenanceStatus;
  isUnverified: boolean;
  verificationStatus?: VerificationStatus;
  verificationReason?: string | null;
  verificationMethod?: VerificationMethod | string | null;
  verifiedAt?: string | null;
  accessLimitations?: string | null;
  isExcludedFromAnalysis?: boolean;
  exclusionReason?: string | null;
  excludedBy?: string | null;
  excludedAt?: string | null;
  concordanceOutcome?: ConcordanceOutcome | string | null;
  concordanceNotes?: string | null;
  concordanceAuditedAt?: string | null;
  correctedExcerpt?: string | null;
  originalExcerpt?: string | null;
  createdAt: string;
  classification?: ClassificationDto | null;
  goldenRecord?: GoldenRecordDto | null;
}

export interface ClassificationDto {
  id: string;
  recordId: string;
  modelName: string;
  promptVersion: string;
  lifecycleStage: LifecycleStage;
  triggers: string[];
  investorMotivations: string[];
  expectations: string[];
  behaviors: string[];
  statedIntentions?: string[];
  concerns: string[];
  workarounds: string[];
  unmetNeeds: string[];
  continuationOutcome: ContinuationOutcome;
  explicitlyStatedAttributes: ExplicitAttributes;
  verbatimEvidenceSpans: VerbatimEvidenceSpan[];
  confidenceScore: number;
  uncertaintyFlag?: string | null;
  counterEvidenceNotes?: string | null;
  aiReasoning?: string | null;
  evidenceType?: EvidenceType | null;
  analysisDecision?: AnalysisDecision | null;
  isRelevant?: boolean | null;
  supportedClaims?: string[];
  inferredOrUnsupportedClaims?: string[];
  counterEvidenceDirection?: CounterEvidenceDirection | null;
  abstentionReason?: string | null;
  reviewStatus: ReviewStatus;
  reviewTimestamp?: string | null;
  reviewedBy?: string | null;
  createdAt: string;
  humanCorrections?: HumanCorrectionDto[];
}

export interface HumanCorrectionDto {
  id: string;
  classificationId: string;
  fieldName: string;
  originalAiValue: string;
  correctedValue: string;
  correctionRationale: string;
  correctedBy: string;
  isTestFixture: boolean;
  createdAt: string;
}

export interface GoldenRecordDto {
  id: string;
  recordId: string;
  benchmarkLifecycleStage: LifecycleStage;
  benchmarkTriggers: string[];
  benchmarkConcerns: string[];
  benchmarkContinuationOutcome: ContinuationOutcome;
  benchmarkAttributes: ExplicitAttributes;
  benchmarkUnmetNeeds: string[];
  benchmarkNotes?: string | null;
  annotatorId: string;
  isGenuine: boolean;
  labelProvenance: LabelProvenance;
  createdAt: string;
  updatedAt?: string;
}

export interface EvaluationRunDto {
  id: string;
  modelName: string;
  promptVersion: string;
  totalRecords: number;
  accuracy: number;
  macroF1: number;
  cohensKappa: number;
  stageMetricsJson: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  confusionMatrixJson: Record<string, Record<string, number>>;
  errorAnalysisJson: Array<{
    recordId: string;
    originalText: string;
    groundTruthStage: string;
    predictedStage: string;
    errorType: string;
    explanation: string;
  }>;
  limitationsNotes?: string | null;
  durationMs: number;
  createdAt: string;
}

export interface OpportunityDto {
  id: string;
  title: string;
  hypothesis: string;
  targetLifecycleStage: LifecycleStage;
  primaryGrowthLever: GrowthLever;
  evidenceCount: number;
  evidenceStrength: number;
  segmentReach: number;
  implementationFeasibility: number;
  counterEvidenceRisk: number;
  effortScore: number;
  weightedScore: number;
  scoringRationale?: string | null;
  scoringBreakdownJson?: string | null;
  counterEvidenceNotes?: string | null;
  status: OpportunityStatus;
  createdAt: string;
}

export interface ConnectorInfo {
  id: string;
  name: string;
  platform: string;
  status: 'ACTIVE' | 'CONFIGURED' | 'BLOCKED' | 'REQUIRES_CREDENTIALS' | 'AUDITED_EMPTY' | 'RESTRICTED';
  authType: 'API_KEY' | 'OAUTH2' | 'SERVICE_ACCOUNT' | 'MANUAL' | 'PUBLIC_FEED';
  description: string;
  permittedMethods: string;
  blockerReason?: string;
  fallbackMethod: string;
  lastRunAt?: string | null;
  totalRecordsCollected?: number;
  actionableEndpoint?: string;
  actionableType?: 'INGEST_API' | 'AUDIT_PROBE' | 'CSV_IMPORT' | 'MANUAL_FORM';
}

export interface IngestionRunDto {
  id: string;
  sourceName: string;
  collectionMethod: string;
  startTime: string;
  completionTime?: string | null;
  attemptedRequests: number;
  recordsReceived: number;
  recordsAccepted: number;
  recordsRejected: number;
  duplicateCount: number;
  errorCount: number;
  errorDescription?: string | null;
  isSuccess: boolean;
  status: string;
  metadataJson?: string | null;
  createdAt: string;
}

