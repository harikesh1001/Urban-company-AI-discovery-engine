import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";

const InsightCreateSchema = z.object({
  title: z.string().min(3),
  summary: z.string().min(10),
  epistemicStatus: z.enum(["EXPLORATORY_DISCOVERY", "VALIDATED_RESEARCH"]),
});

export async function GET() {
  const insights = await prisma.researchInsight.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ insights });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const body = await request.json();
  const parsed = InsightCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const insight = await prisma.researchInsight.create({
    data: {
      insightCode: `INS-${Date.now()}`,
      title: parsed.data.title,
      researchLane: parsed.data.epistemicStatus,
      directObservationSummary: parsed.data.summary,
      researcherInterpretation: parsed.data.summary,
      unknownsAndLimitations: "Pending additional cross-source validation.",
    },
  });
  return NextResponse.json({ insight }, { status: 201 });
}
