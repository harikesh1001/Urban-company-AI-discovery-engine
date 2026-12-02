import { prisma } from "@/lib/db";
import { calculateUrbanCompanyOpportunityScore } from "@/lib/scoring";

export async function listEvidenceRecords(filters?: {
  provenanceTier?: string;
  domainScope?: string;
  search?: string;
  limit?: number;
}) {
  const limit = Math.min(filters?.limit ?? 50, 200);
  return prisma.sourceRecord.findMany({
    where: {
      ...(filters?.provenanceTier ? { provenanceTier: filters.provenanceTier } : {}),
      ...(filters?.domainScope ? { domainScope: filters.domainScope } : {}),
      ...(filters?.search
        ? { sanitizedContent: { contains: filters.search, mode: "insensitive" } }
        : {}),
    },
    include: {
      occurrences: {
        include: { source: true },
        orderBy: { id: "desc" },
      },
      classifications: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      evidenceSpans: true,
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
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
  return prisma.sourceRecord.update({
    where: { id: recordId },
    data: { provenanceTier },
  });
}

export async function submitHumanReview(input: {
  classificationId: string;
  reviewerName: string;
  decision: "APPROVED" | "CORRECTED" | "REJECTED";
  correctedDomainScope?: string;
  correctedAspectTagsJson?: string;
  notes?: string;
}) {
  const review = await prisma.humanReview.create({
    data: {
      classificationId: input.classificationId,
      reviewerActor: input.reviewerName,
      reviewOutcome: input.decision,
      priorStateJson: {},
      correctedStateJson: input.correctedAspectTagsJson
        ? { aspectTags: input.correctedAspectTagsJson }
        : undefined,
      rationale: input.notes ?? "Human review submitted.",
    },
  });

  await prisma.aIClassification.update({
    where: { id: input.classificationId },
    data: {
      reviewStatus: input.decision,
    },
  });

  return review;
}

export async function createResearchTheme(input: {
  title: string;
  description: string;
  epistemicStatus: "EXPLORATORY_DISCOVERY" | "VALIDATED_RESEARCH";
  evidenceLinks: Array<{
    sourceOccurrenceId: string;
    stance: "SUPPORTING" | "COUNTEREVIDENCE" | "CONTEXTUAL";
    rationale?: string;
  }>;
}) {
  if (input.evidenceLinks.length === 0) {
    throw new Error("A theme must cite at least one exact sourceOccurrenceId.");
  }

  return prisma.researchTheme.create({
    data: {
      themeKey: `THM-${Date.now()}`,
      title: input.title,
      researchLane: input.epistemicStatus,
    },
    include: {
      versions: true,
    },
  });
}

export async function createProductOpportunity(input: {
  title: string;
  problemStatement: string;
  proposedSolution: string;
  epistemicStatus: "EXPLORATORY_DISCOVERY" | "VALIDATED_RESEARCH";
  severityScore: number;
  evidenceStrengthScore: number;
  repeatImpactScore: number;
  addressabilityScore: number;
  feasibilityScore: number;
  evidenceLinks: Array<{
    sourceOccurrenceId: string;
    stance: "SUPPORTING" | "COUNTEREVIDENCE";
    rationale?: string;
  }>;
}) {
  if (input.evidenceLinks.length === 0) {
    throw new Error("An opportunity must cite at least one exact sourceOccurrenceId.");
  }

  const totalScore = calculateUrbanCompanyOpportunityScore({
    severityScore: input.severityScore,
    evidenceStrengthScore: input.evidenceStrengthScore,
    potentialRepeatImpactScore: input.repeatImpactScore,
    customerAddressabilityScore: input.addressabilityScore,
    assignmentFeasibilityScore: input.feasibilityScore,
  });

  const insight = await prisma.researchInsight.create({
    data: {
      insightCode: `INS-${Date.now()}`,
      title: input.title,
      researchLane: input.epistemicStatus,
      directObservationSummary: input.problemStatement,
      researcherInterpretation: input.proposedSolution,
      unknownsAndLimitations: "Pending validation.",
    },
  });

  return prisma.productOpportunity.create({
    data: {
      opportunityCode: `OPP-${Date.now()}`,
      insightId: insight.id,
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
    },
    include: {
      insight: true,
    },
  });
}
