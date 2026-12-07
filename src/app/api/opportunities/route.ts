import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { getOrComputeCached, invalidateCacheKey } from "@/lib/ttlCache";
import { createProductOpportunity } from "@/services/research";

const OppEvidenceLinkSchema = z.object({
  evidenceSpanId: z.string().min(1),
  sourceOccurrenceId: z.string().min(1),
  directionOrRole: z
    .enum(["SUPPORTING_EVIDENCE", "COUNTER_EVIDENCE", "MVP_USER_TEST_OBSERVATION"])
    .default("SUPPORTING_EVIDENCE"),
  note: z.string().min(1).default("Linked evidence."),
});

const OpportunityCreateSchema = z.object({
  insightId: z.string().optional(),
  title: z.string().min(3),
  problemStatement: z.string().min(10),
  proposedSolution: z.string().min(10),
  epistemicStatus: z.enum(["EXPLORATORY_DISCOVERY", "VALIDATED_RESEARCH"]),
  severityScore: z.number().min(1).max(5),
  evidenceStrengthScore: z.number().min(1).max(5),
  repeatImpactScore: z.number().min(1).max(5),
  addressabilityScore: z.number().min(1).max(5),
  feasibilityScore: z.number().min(1).max(5),
  evidenceLinks: z.array(OppEvidenceLinkSchema).min(1),
});

export async function GET() {
  const opportunities = await getOrComputeCached(
    "opportunities:list:v1",
    300_000,
    () =>
      prisma.productOpportunity.findMany({
        include: {
          insight: true,
          opportunityEvidence: {
            include: {
              evidenceSpan: true,
              sourceOccurrence: { include: { source: true } },
            },
          },
        },
        orderBy: { calculatedPriorityScore: "desc" },
      })
  );
  return NextResponse.json(
    { opportunities },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const parsed = OpportunityCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const opportunity = await createProductOpportunity(parsed.data);
    invalidateCacheKey("opportunities:list:v1");
    invalidateCacheKey("analytics:funnel:v1");
    return NextResponse.json({ opportunity }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create opportunity",
      },
      { status: 400 }
    );
  }
}
