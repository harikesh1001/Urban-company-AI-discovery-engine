import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { getOrComputeCached, invalidateCacheKey } from "@/lib/ttlCache";
import { createResearchInsight } from "@/services/research";

const InsightEvidenceLinkSchema = z.object({
  evidenceSpanId: z.string().min(1),
  sourceOccurrenceId: z.string().min(1),
  directionOrRole: z
    .enum(["SUPPORTING_EVIDENCE", "COUNTER_EVIDENCE", "CONTEXTUAL_EVIDENCE"])
    .default("SUPPORTING_EVIDENCE"),
  epistemicClaimBasis: z
    .enum(["DIRECT_OBSERVATION", "AI_INTERPRETATION", "RESEARCHER_INTERPRETATION"])
    .default("DIRECT_OBSERVATION"),
  note: z.string().min(1).default("Linked observation."),
});

const InsightCreateSchema = z.object({
  title: z.string().min(3),
  directObservationSummary: z.string().min(10),
  researcherInterpretation: z.string().min(5).optional(),
  unknownsAndLimitations: z.string().min(5).optional(),
  epistemicStatus: z.enum(["EXPLORATORY_DISCOVERY", "VALIDATED_RESEARCH"]),
  evidenceLinks: z.array(InsightEvidenceLinkSchema).min(1),
});

export async function GET() {
  const insights = await getOrComputeCached("insights:list:v1", 300_000, () =>
    prisma.researchInsight.findMany({
      include: {
        insightEvidence: {
          include: {
            evidenceSpan: true,
            sourceOccurrence: { include: { source: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    })
  );
  return NextResponse.json(
    { insights },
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
    const parsed = InsightCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const insight = await createResearchInsight({
      title: parsed.data.title,
      directObservationSummary: parsed.data.directObservationSummary,
      researcherInterpretation:
        parsed.data.researcherInterpretation ?? parsed.data.directObservationSummary,
      unknownsAndLimitations:
        parsed.data.unknownsAndLimitations ?? "Pending cross-source validation.",
      epistemicStatus: parsed.data.epistemicStatus,
      evidenceLinks: parsed.data.evidenceLinks,
    });
    return NextResponse.json({ insight }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create insight" },
      { status: 400 }
    );
  }
}
