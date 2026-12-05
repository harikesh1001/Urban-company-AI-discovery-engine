import { prisma } from "@/lib/db";
import { calculateUrbanCompanyOpportunityScore } from "@/lib/scoring";

export interface EvidenceLinkInput {
  evidenceSpanId: string;
  sourceOccurrenceId: string;
  directionOrRole:
    | "SUPPORTS_THEME"
    | "CONTRADICTS_THEME"
    | "CONTEXTUAL_ONLY"
    | "SUPPORTING_EVIDENCE"
    | "COUNTER_EVIDENCE"
    | "CONTEXTUAL_EVIDENCE"
    | "MVP_USER_TEST_OBSERVATION";
  epistemicClaimBasis?:
    | "DIRECT_OBSERVATION"
    | "AI_INTERPRETATION"
    | "RESEARCHER_INTERPRETATION";
  note: string;
}

export function deduplicateEvidenceLinks(
  links: EvidenceLinkInput[]
): EvidenceLinkInput[] {
  const seen = new Set<string>();
  const unique: EvidenceLinkInput[] = [];
  for (const link of links) {
    const key = `${link.evidenceSpanId}::${link.sourceOccurrenceId}`;
    if (seen.has(key)) {
      throw new Error(
        `Duplicate evidence relationship for span ${link.evidenceSpanId} and occurrence ${link.sourceOccurrenceId}.`
      );
    }
    seen.add(key);
    unique.push(link);
  }
  return unique;
}

async function assertEvidenceReferencesExist(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  links: EvidenceLinkInput[]
) {
  for (const link of links) {
    const [span, occurrence] = await Promise.all([
      tx.evidenceSpan.findUnique({ where: { id: link.evidenceSpanId } }),
      tx.sourceOccurrence.findUnique({ where: { id: link.sourceOccurrenceId } }),
    ]);
    if (!span) {
      throw new Error(`Referenced EvidenceSpan not found: ${link.evidenceSpanId}`);
    }
    if (!occurrence) {
      throw new Error(
        `Referenced SourceOccurrence not found: ${link.sourceOccurrenceId}`
      );
    }
    if (span.sourceRecordId !== occurrence.sourceRecordId) {
      throw new Error(
        `EvidenceSpan ${link.evidenceSpanId} does not belong to SourceOccurrence ${link.sourceOccurrenceId}'s SourceRecord.`
      );
    }
  }
}

export async function listEvidenceRecords(filters?: {
  provenanceTier?: string;
  domainScope?: string;
  sourceKey?: string;
  hasClassification?: boolean;
  reviewStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const pageSize = Math.min(Math.max(filters?.limit ?? 25, 1), 100);
  const page = Math.max(filters?.page ?? 1, 1);
  const skip = (page - 1) * pageSize;

  const where: any = {
    ...(filters?.provenanceTier ? { provenanceTier: filters.provenanceTier } : {}),
    ...(filters?.domainScope ? { domainScope: filters.domainScope } : {}),
    ...(filters?.sourceKey
      ? { occurrences: { some: { source: { sourceKey: filters.sourceKey } } } }
      : {}),
    ...(filters?.hasClassification === true
      ? { classifications: { some: {} } }
      : filters?.hasClassification === false
        ? { classifications: { none: {} } }
        : {}),
    ...(filters?.reviewStatus
      ? { classifications: { some: { reviewStatus: filters.reviewStatus } } }
      : {}),
    ...(filters?.search
      ? { sanitizedContent: { contains: filters.search, mode: "insensitive" } }
      : {}),
  };

  return prisma.sourceRecord.findMany({
    where,
    include: {
      occurrences: {
        include: { source: true },
        orderBy: { id: "desc" },
      },
      classifications: {
        include: { humanReviews: { orderBy: { reviewedAt: "desc" } } },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      evidenceSpans: true,
    },
    orderBy: { createdAt: "desc" },
    skip,
    take: pageSize,
  });
}

export async function countEvidenceRecords(filters?: {
  provenanceTier?: string;
  domainScope?: string;
  sourceKey?: string;
  hasClassification?: boolean;
  reviewStatus?: string;
  search?: string;
}) {
  const where: any = {
    ...(filters?.provenanceTier ? { provenanceTier: filters.provenanceTier } : {}),
    ...(filters?.domainScope ? { domainScope: filters.domainScope } : {}),
    ...(filters?.sourceKey
      ? { occurrences: { some: { source: { sourceKey: filters.sourceKey } } } }
      : {}),
    ...(filters?.hasClassification === true
      ? { classifications: { some: {} } }
      : filters?.hasClassification === false
        ? { classifications: { none: {} } }
        : {}),
    ...(filters?.reviewStatus
      ? { classifications: { some: { reviewStatus: filters.reviewStatus } } }
      : {}),
    ...(filters?.search
      ? { sanitizedContent: { contains: filters.search, mode: "insensitive" } }
      : {}),
  };

  return prisma.sourceRecord.count({ where });
}

export async function verifyRecordProvenance(
  recordId: string,
  provenanceTier:
    | "VERIFIED_PUBLIC"
    | "UNVERIFIED_PUBLIC_CANDIDATE"
    | "GENUINE_INTERVIEW_NOTE"
    | "RECONSTRUCTED_EXAMPLE"
    | "SYNTHETIC_TEST_FIXTURE"
) {
  const verificationStatus =
    provenanceTier === "VERIFIED_PUBLIC" ||
    provenanceTier === "GENUINE_INTERVIEW_NOTE"
      ? "VERIFIED_BY_RESEARCHER"
      : provenanceTier === "SYNTHETIC_TEST_FIXTURE"
        ? "NOT_APPLICABLE"
        : "UNREVIEWED";

  return prisma.sourceRecord.update({
    where: { id: recordId },
    data: {
      provenanceTier,
      researcherVerificationStatus: verificationStatus,
    },
  });
}

export async function submitHumanReview(input: {
  classificationId: string;
  reviewerName: string;
  decision:
    | "APPROVED_AS_IS"
    | "REVISED_WITH_CORRECTIONS"
    | "REJECTED_OVERREACH"
    | "FLAGGED_UNCERTAIN"
    | "APPROVED"
    | "CORRECTED"
    | "REJECTED";
  correctedDomainScope?: string;
  correctedAspectTagsJson?: string;
  notes?: string;
}) {
  const normalizedOutcome =
    input.decision === "APPROVED"
      ? "APPROVED_AS_IS"
      : input.decision === "CORRECTED"
        ? "REVISED_WITH_CORRECTIONS"
        : input.decision === "REJECTED"
          ? "REJECTED_OVERREACH"
          : input.decision;

  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.aIClassification.findUniqueOrThrow({
        where: { id: input.classificationId },
      });

      const review = await tx.humanReview.create({
        data: {
          classificationId: input.classificationId,
          reviewerActor: input.reviewerName,
          reviewOutcome: normalizedOutcome,
          priorStateJson: {
            reviewStatus: existing.reviewStatus,
            aspectTagsJson: existing.aspectTagsJson,
          },
          correctedStateJson: input.correctedAspectTagsJson
            ? { aspectTags: input.correctedAspectTagsJson }
            : undefined,
          rationale: input.notes?.trim() || "Human review submitted.",
        },
      });

      await tx.aIClassification.update({
        where: { id: input.classificationId },
        data: {
          reviewStatus: normalizedOutcome,
        },
      });

      return review;
    },
    { maxWait: 10000, timeout: 25000 }
  );
}

export async function createResearchTheme(input: {
  title: string;
  description: string;
  epistemicStatus: "EXPLORATORY_DISCOVERY" | "VALIDATED_RESEARCH";
  evidenceLinks: EvidenceLinkInput[];
}) {
  if (input.evidenceLinks.length === 0) {
    throw new Error("A theme must cite at least one evidence link.");
  }
  const uniqueLinks = deduplicateEvidenceLinks(input.evidenceLinks);

  return prisma.$transaction(
    async (tx) => {
      await assertEvidenceReferencesExist(tx, uniqueLinks);

      const theme = await tx.researchTheme.create({
        data: {
          themeKey: `THM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: input.title,
          researchLane: input.epistemicStatus,
          lifecycleState:
            input.epistemicStatus === "VALIDATED_RESEARCH" ? "VALIDATED" : "CANDIDATE",
          currentVersionNumber: 1,
        },
      });

      const version = await tx.themeVersion.create({
        data: {
          themeId: theme.id,
          versionNumber: 1,
          titleSnapshot: input.title,
          definitionSnapshot: input.description,
          changeType: "CREATION",
          changeRationale: "Initial theme synthesis with linked evidence.",
        },
      });

      await tx.themeEvidence.createMany({
        data: uniqueLinks.map((link) => ({
          themeVersionId: version.id,
          evidenceSpanId: link.evidenceSpanId,
          sourceOccurrenceId: link.sourceOccurrenceId,
          evidenceDirection:
            link.directionOrRole === "CONTRADICTS_THEME" ||
            link.directionOrRole === "COUNTER_EVIDENCE"
              ? "CONTRADICTS_THEME"
              : link.directionOrRole === "CONTEXTUAL_ONLY" ||
                  link.directionOrRole === "CONTEXTUAL_EVIDENCE"
                ? "CONTEXTUAL_ONLY"
                : "SUPPORTS_THEME",
          relevanceNote: link.note || "Linked during theme creation.",
        })),
      });

      return tx.researchTheme.findUniqueOrThrow({
        where: { id: theme.id },
        include: {
          versions: {
            include: {
              themeEvidence: {
                include: {
                  evidenceSpan: true,
                  sourceOccurrence: { include: { source: true } },
                },
              },
            },
            orderBy: { versionNumber: "desc" },
          },
        },
      });
    },
    { maxWait: 10000, timeout: 25000 }
  );
}

export async function createResearchInsight(input: {
  title: string;
  directObservationSummary: string;
  researcherInterpretation: string;
  unknownsAndLimitations: string;
  epistemicStatus: "EXPLORATORY_DISCOVERY" | "VALIDATED_RESEARCH";
  evidenceLinks: EvidenceLinkInput[];
}) {
  if (input.evidenceLinks.length === 0) {
    throw new Error("An insight must cite at least one evidence link.");
  }
  const uniqueLinks = deduplicateEvidenceLinks(input.evidenceLinks);

  return prisma.$transaction(
    async (tx) => {
      await assertEvidenceReferencesExist(tx, uniqueLinks);

      const insight = await tx.researchInsight.create({
        data: {
          insightCode: `INS-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: input.title,
          researchLane: input.epistemicStatus,
          directObservationSummary: input.directObservationSummary,
          researcherInterpretation: input.researcherInterpretation,
          unknownsAndLimitations: input.unknownsAndLimitations,
          status:
            input.epistemicStatus === "VALIDATED_RESEARCH" ? "VALIDATED" : "DRAFT",
        },
      });

      await tx.insightEvidence.createMany({
        data: uniqueLinks.map((link) => ({
          insightId: insight.id,
          evidenceSpanId: link.evidenceSpanId,
          sourceOccurrenceId: link.sourceOccurrenceId,
          evidenceRole:
            link.directionOrRole === "COUNTER_EVIDENCE" ||
            link.directionOrRole === "CONTRADICTS_THEME"
              ? "COUNTER_EVIDENCE"
              : link.directionOrRole === "CONTEXTUAL_EVIDENCE" ||
                  link.directionOrRole === "CONTEXTUAL_ONLY"
                ? "CONTEXTUAL_EVIDENCE"
                : "SUPPORTING_EVIDENCE",
          epistemicClaimBasis: link.epistemicClaimBasis ?? "DIRECT_OBSERVATION",
          reasoning: link.note || "Supporting observation linked to insight.",
        })),
      });

      return tx.researchInsight.findUniqueOrThrow({
        where: { id: insight.id },
        include: {
          insightEvidence: {
            include: {
              evidenceSpan: true,
              sourceOccurrence: { include: { source: true } },
            },
          },
        },
      });
    },
    { maxWait: 10000, timeout: 25000 }
  );
}

export async function createProductOpportunity(input: {
  insightId?: string;
  title: string;
  problemStatement: string;
  proposedSolution: string;
  epistemicStatus: "EXPLORATORY_DISCOVERY" | "VALIDATED_RESEARCH";
  severityScore: number;
  evidenceStrengthScore: number;
  repeatImpactScore: number;
  addressabilityScore: number;
  feasibilityScore: number;
  evidenceLinks: EvidenceLinkInput[];
}) {
  if (input.evidenceLinks.length === 0) {
    throw new Error("An opportunity must cite at least one evidence link.");
  }
  const uniqueLinks = deduplicateEvidenceLinks(input.evidenceLinks);

  const totalScore = calculateUrbanCompanyOpportunityScore({
    severityScore: input.severityScore,
    evidenceStrengthScore: input.evidenceStrengthScore,
    potentialRepeatImpactScore: input.repeatImpactScore,
    customerAddressabilityScore: input.addressabilityScore,
    assignmentFeasibilityScore: input.feasibilityScore,
  });

  return prisma.$transaction(
    async (tx) => {
      await assertEvidenceReferencesExist(tx, uniqueLinks);

      let resolvedInsightId = input.insightId;
      if (resolvedInsightId) {
        const existingInsight = await tx.researchInsight.findUnique({
          where: { id: resolvedInsightId },
        });
        if (!existingInsight) {
          throw new Error(`Referenced ResearchInsight not found: ${resolvedInsightId}`);
        }
      } else {
        const createdInsight = await tx.researchInsight.create({
          data: {
            insightCode: `INS-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `Insight backing: ${input.title}`,
            researchLane: input.epistemicStatus,
            directObservationSummary: input.problemStatement,
            researcherInterpretation: input.proposedSolution,
            unknownsAndLimitations:
              "Auto-created insight container; pending cross-source validation.",
          },
        });
        resolvedInsightId = createdInsight.id;
      }

      const opp = await tx.productOpportunity.create({
        data: {
          opportunityCode: `OPP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          insightId: resolvedInsightId,
          title: input.title,
          problemStatement: input.problemStatement,
          proposedSolution: input.proposedSolution,
          targetCohortScope: "Urban Company core home services customers",
          severityScore: input.severityScore,
          evidenceStrengthScore: input.evidenceStrengthScore,
          potentialRepeatImpactScore: input.repeatImpactScore,
          customerAddressabilityScore: input.addressabilityScore,
          assignmentFeasibilityScore: input.feasibilityScore,
          calculatedPriorityScore: totalScore.normalizedScoreOutOf100,
          status:
            input.epistemicStatus === "VALIDATED_RESEARCH"
              ? "RESEARCHER_REVIEWED"
              : "PROVISIONAL_CONCEPT",
        },
      });

      await tx.opportunityEvidence.createMany({
        data: uniqueLinks.map((link) => ({
          opportunityId: opp.id,
          evidenceSpanId: link.evidenceSpanId,
          sourceOccurrenceId: link.sourceOccurrenceId,
          evidenceRole:
            link.directionOrRole === "COUNTER_EVIDENCE" ||
            link.directionOrRole === "CONTRADICTS_THEME"
              ? "COUNTER_EVIDENCE"
              : link.directionOrRole === "MVP_USER_TEST_OBSERVATION"
                ? "MVP_USER_TEST_OBSERVATION"
                : "SUPPORTING_EVIDENCE",
          relevanceRationale: link.note || "Linked evidence for opportunity prioritization.",
        })),
      });

      return tx.productOpportunity.findUniqueOrThrow({
        where: { id: opp.id },
        include: {
          insight: true,
          opportunityEvidence: {
            include: {
              evidenceSpan: true,
              sourceOccurrence: { include: { source: true } },
            },
          },
        },
      });
    },
    { maxWait: 10000, timeout: 25000 }
  );
}
