import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { createProductOpportunity } from "@/services/research";

const OpportunityCreateSchema = z.object({
  title: z.string().min(3),
  problemStatement: z.string().min(10),
  proposedSolution: z.string().min(10),
  epistemicStatus: z.enum(["EXPLORATORY_DISCOVERY", "VALIDATED_RESEARCH"]),
  severityScore: z.number().min(1).max(5),
  evidenceStrengthScore: z.number().min(1).max(5),
  repeatImpactScore: z.number().min(1).max(5),
  addressabilityScore: z.number().min(1).max(5),
  feasibilityScore: z.number().min(1).max(5),
  evidenceLinks: z
    .array(
      z.object({
        sourceOccurrenceId: z.string().min(1),
        stance: z.enum(["SUPPORTING", "COUNTEREVIDENCE"]),
        rationale: z.string().optional(),
      })
    )
    .min(1),
});

export async function GET() {
  const opportunities = await prisma.productOpportunity.findMany({
    include: {
      insight: true,
    },
    orderBy: { id: "desc" },
  });
  return NextResponse.json({ opportunities });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const body = await request.json();
  const parsed = OpportunityCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const opportunity = await createProductOpportunity(parsed.data);
  return NextResponse.json({ opportunity }, { status: 201 });
}
