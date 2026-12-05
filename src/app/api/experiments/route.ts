import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";

const CreateExperimentSchema = z.object({
  title: z.string().min(3).max(160),
  hypothesis: z.string().min(5).max(1000),
  customerProblem: z.string().min(5).max(1000),
  targetSegment: z.string().min(2).max(200),
  proposedSolution: z.string().min(5).max(1000),
  successMetric: z.string().min(3).max(300),
  baselineValue: z.string().max(120).optional(),
  targetValue: z.string().min(1).max(120),
  experimentType: z.enum([
    "PROTOTYPE_USABILITY",
    "CONCIERGE_MVP",
    "LANDING_PAGE",
    "FIELD_STUDY",
  ]),
  status: z
    .enum(["PROPOSED", "IN_PROGRESS", "COMPLETED", "INCONCLUSIVE"])
    .default("PROPOSED"),
  evidenceNotes: z.string().max(1000).optional(),
  opportunityId: z.string().optional(),
});

const UpdateExperimentSchema = z.object({
  id: z.string().min(1),
  status: z
    .enum(["PROPOSED", "IN_PROGRESS", "COMPLETED", "INCONCLUSIVE"])
    .optional(),
  resultsSummary: z.string().max(1500).optional(),
  evidenceNotes: z.string().max(1000).optional(),
});

export async function GET() {
  const experiments = await prisma.researchExperiment.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ experiments });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const body = await request.json();
  const parsed = CreateExperimentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid experiment payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const experiment = await prisma.researchExperiment.create({
    data: parsed.data,
  });
  return NextResponse.json({ experiment }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const body = await request.json();
  const parsed = UpdateExperimentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid experiment update", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { id, ...rest } = parsed.data;
  const experiment = await prisma.researchExperiment.update({
    where: { id },
    data: rest,
  });
  return NextResponse.json({ experiment });
}
