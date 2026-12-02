-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Source" (
    "id" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "domain" TEXT,
    "attributionTier" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "accessMethod" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceCollectionRun" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "runStatus" TEXT NOT NULL DEFAULT 'RUNNING',
    "recordsAttempted" INTEGER NOT NULL DEFAULT 0,
    "recordsAccepted" INTEGER NOT NULL DEFAULT 0,
    "recordsRejected" INTEGER NOT NULL DEFAULT 0,
    "analyticalDuplicateCount" INTEGER NOT NULL DEFAULT 0,
    "newOccurrenceCount" INTEGER NOT NULL DEFAULT 0,
    "filterReasonCountsJson" JSONB NOT NULL DEFAULT '{}',
    "failureReason" TEXT,
    "initiatedByActor" TEXT NOT NULL DEFAULT 'Lead PM Researcher',

    CONSTRAINT "SourceCollectionRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceRecord" (
    "id" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "rawContentSha256" TEXT NOT NULL,
    "sanitizedContent" TEXT NOT NULL,
    "normalizedEnglishText" TEXT,
    "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
    "canonicalRecordId" TEXT,
    "domainScope" TEXT NOT NULL DEFAULT 'URBAN_COMPANY_SPECIFIC',
    "provenanceTier" TEXT NOT NULL DEFAULT 'UNVERIFIED_PUBLIC_CANDIDATE',
    "researcherVerificationStatus" TEXT NOT NULL DEFAULT 'UNREVIEWED',
    "language" TEXT NOT NULL DEFAULT 'en',
    "isExcludedFromAnalysis" BOOLEAN NOT NULL DEFAULT false,
    "exclusionReason" TEXT,
    "primaryResearchType" TEXT,
    "consentRecorded" BOOLEAN,
    "consentCapturedAt" TIMESTAMP(3),
    "researchProtocolVersion" TEXT,
    "isTombstoned" BOOLEAN NOT NULL DEFAULT false,
    "tombstonedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SourceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceOccurrence" (
    "id" TEXT NOT NULL,
    "sourceRecordId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "collectionRunId" TEXT NOT NULL,
    "externalRecordId" TEXT,
    "threadExternalId" TEXT,
    "sourceUrl" TEXT,
    "authorPseudonym" TEXT,
    "publishedAt" TIMESTAMP(3),
    "publicationDateStatus" TEXT NOT NULL DEFAULT 'UNKNOWN_DATE',
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verificationStatus" TEXT NOT NULL DEFAULT 'UNVERIFIED_CANDIDATE',
    "verificationMethod" TEXT NOT NULL DEFAULT 'UNVERIFIED',
    "verifiedByActor" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "platformMetadataJson" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "SourceOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceSpan" (
    "id" TEXT NOT NULL,
    "sourceRecordId" TEXT NOT NULL,
    "classificationId" TEXT,
    "startOffset" INTEGER NOT NULL,
    "endOffset" INTEGER NOT NULL,
    "exactText" TEXT NOT NULL,
    "spanType" TEXT NOT NULL,
    "spanIntegrityStatus" TEXT NOT NULL DEFAULT 'VERBATIM_MATCHED',
    "claimSupportAuditStatus" TEXT NOT NULL DEFAULT 'UNAUDITED',
    "auditedByActor" TEXT,
    "auditedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceSpan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIClassification" (
    "id" TEXT NOT NULL,
    "sourceRecordId" TEXT NOT NULL,
    "classificationVersion" TEXT NOT NULL DEFAULT 'uc-taxonomy-v1.0.0',
    "classificationSource" TEXT NOT NULL,
    "modelIdentifier" TEXT NOT NULL,
    "customerRelationshipType" TEXT NOT NULL,
    "reportedRepeatBehavior" TEXT NOT NULL,
    "epistemicClaimBasis" TEXT NOT NULL,
    "aspectTagsJson" JSONB NOT NULL DEFAULT '[]',
    "confidenceScore" DOUBLE PRECISION,
    "uncertaintyFlag" TEXT NOT NULL DEFAULT 'NONE',
    "rawOutputJson" JSONB NOT NULL,
    "reviewStatus" TEXT NOT NULL DEFAULT 'UNREVIEWED_CANDIDATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIClassification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HumanReview" (
    "id" TEXT NOT NULL,
    "classificationId" TEXT NOT NULL,
    "reviewerActor" TEXT NOT NULL DEFAULT 'Lead PM Researcher',
    "reviewOutcome" TEXT NOT NULL,
    "priorStateJson" JSONB NOT NULL,
    "correctedStateJson" JSONB,
    "rationale" TEXT NOT NULL,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HumanReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchTheme" (
    "id" TEXT NOT NULL,
    "themeKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "researchLane" TEXT NOT NULL DEFAULT 'EXPLORATORY_DISCOVERY',
    "domainScope" TEXT NOT NULL DEFAULT 'URBAN_COMPANY_SPECIFIC',
    "lifecycleState" TEXT NOT NULL DEFAULT 'CANDIDATE',
    "currentVersionNumber" INTEGER NOT NULL DEFAULT 1,
    "classificationTagsJson" JSONB NOT NULL DEFAULT '[]',
    "dominantDisplayCategory" TEXT,
    "dominantDisplayStage" TEXT,
    "repeatBlockerSeverity" INTEGER NOT NULL DEFAULT 3,
    "curatedByActor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchTheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThemeVersion" (
    "id" TEXT NOT NULL,
    "themeId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "titleSnapshot" TEXT NOT NULL,
    "definitionSnapshot" TEXT NOT NULL,
    "changeType" TEXT NOT NULL,
    "previousVersionId" TEXT,
    "predecessorThemeIdsJson" JSONB NOT NULL DEFAULT '[]',
    "successorThemeIdsJson" JSONB NOT NULL DEFAULT '[]',
    "taxonomyVersionCode" TEXT NOT NULL DEFAULT 'uc-taxonomy-v1.0.0',
    "changedByActor" TEXT NOT NULL DEFAULT 'Lead PM Researcher',
    "changeRationale" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "retiredAt" TIMESTAMP(3),

    CONSTRAINT "ThemeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThemeEvidence" (
    "id" TEXT NOT NULL,
    "themeVersionId" TEXT NOT NULL,
    "evidenceSpanId" TEXT NOT NULL,
    "sourceOccurrenceId" TEXT NOT NULL,
    "evidenceDirection" TEXT NOT NULL,
    "isRepresentative" BOOLEAN NOT NULL DEFAULT false,
    "claimSupportVerified" BOOLEAN NOT NULL DEFAULT false,
    "relevanceNote" TEXT NOT NULL,
    "addedByActor" TEXT NOT NULL DEFAULT 'Lead PM Researcher',
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ThemeEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchQuestion" (
    "id" TEXT NOT NULL,
    "parentQuestionId" TEXT,
    "questionText" TEXT NOT NULL,
    "domainScope" TEXT NOT NULL DEFAULT 'URBAN_COMPANY_SPECIFIC',
    "evidenceStatus" TEXT NOT NULL DEFAULT 'UNINVESTIGATED',
    "answerSummary" TEXT,
    "citedOccurrencesJson" JSONB NOT NULL DEFAULT '[]',
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchInsight" (
    "id" TEXT NOT NULL,
    "insightCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "researchLane" TEXT NOT NULL DEFAULT 'EXPLORATORY_DISCOVERY',
    "sourceThemeVersionIdsJson" JSONB NOT NULL DEFAULT '[]',
    "directObservationSummary" TEXT NOT NULL,
    "aiInterpretationSummary" TEXT,
    "researcherInterpretation" TEXT NOT NULL,
    "unknownsAndLimitations" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InsightEvidence" (
    "id" TEXT NOT NULL,
    "insightId" TEXT NOT NULL,
    "evidenceSpanId" TEXT NOT NULL,
    "sourceOccurrenceId" TEXT NOT NULL,
    "evidenceRole" TEXT NOT NULL,
    "epistemicClaimBasis" TEXT NOT NULL,
    "reasoning" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InsightEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductOpportunity" (
    "id" TEXT NOT NULL,
    "opportunityCode" TEXT NOT NULL,
    "insightId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "problemStatement" TEXT NOT NULL,
    "proposedSolution" TEXT NOT NULL,
    "targetCohortScope" TEXT NOT NULL,
    "constraintsVerifiedZeroCost" BOOLEAN NOT NULL DEFAULT true,
    "noDiscountNoPartnerSupplyChange" BOOLEAN NOT NULL DEFAULT true,
    "severityScore" DOUBLE PRECISION NOT NULL,
    "evidenceStrengthScore" DOUBLE PRECISION NOT NULL,
    "potentialRepeatImpactScore" DOUBLE PRECISION NOT NULL,
    "customerAddressabilityScore" DOUBLE PRECISION NOT NULL,
    "assignmentFeasibilityScore" DOUBLE PRECISION NOT NULL,
    "calculatedPriorityScore" DOUBLE PRECISION NOT NULL,
    "pmOverrideScore" DOUBLE PRECISION,
    "pmOverrideRationale" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PROVISIONAL_CONCEPT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpportunityEvidence" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "evidenceSpanId" TEXT NOT NULL,
    "sourceOccurrenceId" TEXT NOT NULL,
    "evidenceRole" TEXT NOT NULL,
    "relevanceRationale" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OpportunityEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoldenSetRecord" (
    "id" TEXT NOT NULL,
    "sourceRecordId" TEXT NOT NULL,
    "expectedRelationshipType" TEXT NOT NULL,
    "expectedRepeatBehavior" TEXT NOT NULL,
    "consensusLabelsJson" JSONB NOT NULL,
    "consensusSpansJson" JSONB NOT NULL,
    "difficultyTier" TEXT NOT NULL,
    "singleAnnotatorFlag" BOOLEAN NOT NULL DEFAULT true,
    "annotationsJson" JSONB NOT NULL DEFAULT '[]',
    "adjudicationNotes" TEXT,
    "curatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GoldenSetRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvaluationRun" (
    "id" TEXT NOT NULL,
    "datasetScope" TEXT NOT NULL,
    "classificationVersionCode" TEXT NOT NULL,
    "totalEvaluatedRecords" INTEGER NOT NULL,
    "perClassCountsJson" JSONB NOT NULL,
    "confusionMatrixJson" JSONB NOT NULL,
    "spanIntegrityRate" DOUBLE PRECISION NOT NULL,
    "humanAuditedClaimSupportRate" DOUBLE PRECISION,
    "macroF1" DOUBLE PRECISION,
    "interAnnotatorAgreementKappa" DOUBLE PRECISION,
    "sampleLimitationNotes" TEXT NOT NULL,
    "runTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvaluationRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvaluationResult" (
    "id" TEXT NOT NULL,
    "evaluationRunId" TEXT NOT NULL,
    "goldenRecordId" TEXT NOT NULL,
    "dimensionKey" TEXT NOT NULL,
    "expectedLabel" TEXT NOT NULL,
    "predictedLabel" TEXT NOT NULL,
    "classificationAgreementPassed" BOOLEAN NOT NULL,
    "spanIntegrityPassed" BOOLEAN NOT NULL,
    "claimSupportAuditOutcome" TEXT NOT NULL DEFAULT 'UNAUDITED',
    "isMeaningfulError" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "EvaluationResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIInteractionLog" (
    "id" TEXT NOT NULL,
    "sourceRecordId" TEXT,
    "promptType" TEXT NOT NULL,
    "modelUsed" TEXT NOT NULL,
    "classificationSource" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "sanitizedPromptPayload" TEXT NOT NULL,
    "rawResponsePayload" TEXT NOT NULL,
    "citedEvidenceSpanIdsJson" JSONB NOT NULL DEFAULT '[]',
    "humanReviewStatus" TEXT NOT NULL DEFAULT 'UNREVIEWED',
    "failureOrCorrectionNote" TEXT,
    "executionTimeMs" INTEGER NOT NULL,
    "httpStatus" INTEGER NOT NULL,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIInteractionLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Source_sourceKey_key" ON "Source"("sourceKey");

-- CreateIndex
CREATE INDEX "Source_attributionTier_idx" ON "Source"("attributionTier");

-- CreateIndex
CREATE INDEX "SourceCollectionRun_sourceId_startedAt_idx" ON "SourceCollectionRun"("sourceId", "startedAt");

-- CreateIndex
CREATE INDEX "SourceCollectionRun_runStatus_idx" ON "SourceCollectionRun"("runStatus");

-- CreateIndex
CREATE INDEX "SourceRecord_contentHash_idx" ON "SourceRecord"("contentHash");

-- CreateIndex
CREATE INDEX "SourceRecord_provenanceTier_domainScope_researcherVerificat_idx" ON "SourceRecord"("provenanceTier", "domainScope", "researcherVerificationStatus");

-- CreateIndex
CREATE INDEX "SourceRecord_primaryResearchType_idx" ON "SourceRecord"("primaryResearchType");

-- CreateIndex
CREATE INDEX "SourceRecord_isExcludedFromAnalysis_idx" ON "SourceRecord"("isExcludedFromAnalysis");

-- CreateIndex
CREATE INDEX "SourceOccurrence_sourceRecordId_idx" ON "SourceOccurrence"("sourceRecordId");

-- CreateIndex
CREATE INDEX "SourceOccurrence_publishedAt_idx" ON "SourceOccurrence"("publishedAt" DESC);

-- CreateIndex
CREATE INDEX "SourceOccurrence_verificationStatus_idx" ON "SourceOccurrence"("verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "SourceOccurrence_sourceId_externalRecordId_key" ON "SourceOccurrence"("sourceId", "externalRecordId");

-- CreateIndex
CREATE INDEX "EvidenceSpan_sourceRecordId_idx" ON "EvidenceSpan"("sourceRecordId");

-- CreateIndex
CREATE INDEX "EvidenceSpan_spanIntegrityStatus_claimSupportAuditStatus_idx" ON "EvidenceSpan"("spanIntegrityStatus", "claimSupportAuditStatus");

-- CreateIndex
CREATE INDEX "AIClassification_sourceRecordId_reviewStatus_idx" ON "AIClassification"("sourceRecordId", "reviewStatus");

-- CreateIndex
CREATE INDEX "AIClassification_classificationSource_idx" ON "AIClassification"("classificationSource");

-- CreateIndex
CREATE INDEX "AIClassification_customerRelationshipType_reportedRepeatBeh_idx" ON "AIClassification"("customerRelationshipType", "reportedRepeatBehavior");

-- CreateIndex
CREATE INDEX "HumanReview_classificationId_reviewOutcome_idx" ON "HumanReview"("classificationId", "reviewOutcome");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchTheme_themeKey_key" ON "ResearchTheme"("themeKey");

-- CreateIndex
CREATE INDEX "ResearchTheme_researchLane_lifecycleState_domainScope_idx" ON "ResearchTheme"("researchLane", "lifecycleState", "domainScope");

-- CreateIndex
CREATE UNIQUE INDEX "ThemeVersion_themeId_versionNumber_key" ON "ThemeVersion"("themeId", "versionNumber");

-- CreateIndex
CREATE INDEX "ThemeEvidence_sourceOccurrenceId_idx" ON "ThemeEvidence"("sourceOccurrenceId");

-- CreateIndex
CREATE UNIQUE INDEX "ThemeEvidence_themeVersionId_evidenceSpanId_sourceOccurrenc_key" ON "ThemeEvidence"("themeVersionId", "evidenceSpanId", "sourceOccurrenceId");

-- CreateIndex
CREATE INDEX "ResearchQuestion_evidenceStatus_idx" ON "ResearchQuestion"("evidenceStatus");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchInsight_insightCode_key" ON "ResearchInsight"("insightCode");

-- CreateIndex
CREATE INDEX "InsightEvidence_sourceOccurrenceId_idx" ON "InsightEvidence"("sourceOccurrenceId");

-- CreateIndex
CREATE UNIQUE INDEX "InsightEvidence_insightId_evidenceSpanId_sourceOccurrenceId_key" ON "InsightEvidence"("insightId", "evidenceSpanId", "sourceOccurrenceId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductOpportunity_opportunityCode_key" ON "ProductOpportunity"("opportunityCode");

-- CreateIndex
CREATE INDEX "OpportunityEvidence_sourceOccurrenceId_idx" ON "OpportunityEvidence"("sourceOccurrenceId");

-- CreateIndex
CREATE UNIQUE INDEX "OpportunityEvidence_opportunityId_evidenceSpanId_sourceOccu_key" ON "OpportunityEvidence"("opportunityId", "evidenceSpanId", "sourceOccurrenceId");

-- CreateIndex
CREATE UNIQUE INDEX "GoldenSetRecord_sourceRecordId_key" ON "GoldenSetRecord"("sourceRecordId");

-- CreateIndex
CREATE INDEX "EvaluationResult_evaluationRunId_isMeaningfulError_idx" ON "EvaluationResult"("evaluationRunId", "isMeaningfulError");

-- CreateIndex
CREATE INDEX "AIInteractionLog_createdAt_idx" ON "AIInteractionLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "AIInteractionLog_sourceRecordId_idx" ON "AIInteractionLog"("sourceRecordId");

-- AddForeignKey
ALTER TABLE "SourceCollectionRun" ADD CONSTRAINT "SourceCollectionRun_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceRecord" ADD CONSTRAINT "SourceRecord_canonicalRecordId_fkey" FOREIGN KEY ("canonicalRecordId") REFERENCES "SourceRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceOccurrence" ADD CONSTRAINT "SourceOccurrence_sourceRecordId_fkey" FOREIGN KEY ("sourceRecordId") REFERENCES "SourceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceOccurrence" ADD CONSTRAINT "SourceOccurrence_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceOccurrence" ADD CONSTRAINT "SourceOccurrence_collectionRunId_fkey" FOREIGN KEY ("collectionRunId") REFERENCES "SourceCollectionRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceSpan" ADD CONSTRAINT "EvidenceSpan_sourceRecordId_fkey" FOREIGN KEY ("sourceRecordId") REFERENCES "SourceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceSpan" ADD CONSTRAINT "EvidenceSpan_classificationId_fkey" FOREIGN KEY ("classificationId") REFERENCES "AIClassification"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIClassification" ADD CONSTRAINT "AIClassification_sourceRecordId_fkey" FOREIGN KEY ("sourceRecordId") REFERENCES "SourceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HumanReview" ADD CONSTRAINT "HumanReview_classificationId_fkey" FOREIGN KEY ("classificationId") REFERENCES "AIClassification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThemeVersion" ADD CONSTRAINT "ThemeVersion_themeId_fkey" FOREIGN KEY ("themeId") REFERENCES "ResearchTheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThemeVersion" ADD CONSTRAINT "ThemeVersion_previousVersionId_fkey" FOREIGN KEY ("previousVersionId") REFERENCES "ThemeVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThemeEvidence" ADD CONSTRAINT "ThemeEvidence_themeVersionId_fkey" FOREIGN KEY ("themeVersionId") REFERENCES "ThemeVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThemeEvidence" ADD CONSTRAINT "ThemeEvidence_evidenceSpanId_fkey" FOREIGN KEY ("evidenceSpanId") REFERENCES "EvidenceSpan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThemeEvidence" ADD CONSTRAINT "ThemeEvidence_sourceOccurrenceId_fkey" FOREIGN KEY ("sourceOccurrenceId") REFERENCES "SourceOccurrence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchQuestion" ADD CONSTRAINT "ResearchQuestion_parentQuestionId_fkey" FOREIGN KEY ("parentQuestionId") REFERENCES "ResearchQuestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsightEvidence" ADD CONSTRAINT "InsightEvidence_insightId_fkey" FOREIGN KEY ("insightId") REFERENCES "ResearchInsight"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsightEvidence" ADD CONSTRAINT "InsightEvidence_evidenceSpanId_fkey" FOREIGN KEY ("evidenceSpanId") REFERENCES "EvidenceSpan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InsightEvidence" ADD CONSTRAINT "InsightEvidence_sourceOccurrenceId_fkey" FOREIGN KEY ("sourceOccurrenceId") REFERENCES "SourceOccurrence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductOpportunity" ADD CONSTRAINT "ProductOpportunity_insightId_fkey" FOREIGN KEY ("insightId") REFERENCES "ResearchInsight"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OpportunityEvidence" ADD CONSTRAINT "OpportunityEvidence_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "ProductOpportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OpportunityEvidence" ADD CONSTRAINT "OpportunityEvidence_evidenceSpanId_fkey" FOREIGN KEY ("evidenceSpanId") REFERENCES "EvidenceSpan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OpportunityEvidence" ADD CONSTRAINT "OpportunityEvidence_sourceOccurrenceId_fkey" FOREIGN KEY ("sourceOccurrenceId") REFERENCES "SourceOccurrence"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoldenSetRecord" ADD CONSTRAINT "GoldenSetRecord_sourceRecordId_fkey" FOREIGN KEY ("sourceRecordId") REFERENCES "SourceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationResult" ADD CONSTRAINT "EvaluationResult_evaluationRunId_fkey" FOREIGN KEY ("evaluationRunId") REFERENCES "EvaluationRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvaluationResult" ADD CONSTRAINT "EvaluationResult_goldenRecordId_fkey" FOREIGN KEY ("goldenRecordId") REFERENCES "GoldenSetRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIInteractionLog" ADD CONSTRAINT "AIInteractionLog_sourceRecordId_fkey" FOREIGN KEY ("sourceRecordId") REFERENCES "SourceRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

