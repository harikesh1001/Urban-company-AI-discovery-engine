import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { getOrComputeCached, invalidateCacheKey } from "@/lib/ttlCache";
import {
  annotateGoldenSetRecord,
  runGoldenSetEvaluation,
} from "@/services/evaluation";

const AnnotateSchema = z.object({
  action: z.literal("ANNOTATE"),
  sourceRecordId: z.string().min(1),
  annotatorName: z.string().min(2),
  expectedRelationshipType: z.string().min(2),
  expectedRepeatBehavior: z.string().min(2),
  expectedFrictionCategory: z.string().min(2),
  expectedSpans: z
    .array(z.object({ exactText: z.string().min(3), spanType: z.string().min(2) }))
    .default([]),
  difficultyTier: z
    .enum(["STRAIGHTFORWARD", "AMBIGUOUS", "HARD_COUNTER_EXAMPLE"])
    .default("STRAIGHTFORWARD"),
  secondAnnotatorName: z.string().optional(),
  adjudicationNotes: z.string().optional(),
});

const RunEvalSchema = z.object({
  action: z.literal("RUN_EVALUATION"),
  datasetScope: z
    .enum(["GENUINE_PUBLIC_GOLD_SET", "SYNTHETIC_FIXTURE_SMOKE_TEST"])
    .default("GENUINE_PUBLIC_GOLD_SET"),
});

const EvalPostSchema = z.discriminatedUnion("action", [
  AnnotateSchema,
  RunEvalSchema,
]);

export async function GET() {
  const payload = await getOrComputeCached(
    "evaluation:summary:v1",
    300_000,
    async () => {
      const [goldenSetCount, goldenRecords, runs, aiLogs] = await Promise.all([
        prisma.goldenSetRecord.count(),
        prisma.goldenSetRecord.findMany({
          include: { sourceRecord: true },
          orderBy: { curatedAt: "desc" },
          take: 25,
        }),
        prisma.evaluationRun.findMany({
          include: { results: true },
          orderBy: { runTimestamp: "desc" },
          take: 10,
        }),
        prisma.aIInteractionLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 25,
        }),
      ]);

      return {
        goldenSetCount,
        goldenRecords,
        evaluationRuns: runs,
        aiInteractionLogs: aiLogs,
      };
    }
  );

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const parsed = EvalPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.action === "ANNOTATE") {
      const golden = await annotateGoldenSetRecord(parsed.data);
      return NextResponse.json({ golden }, { status: 201 });
    }

    const evaluationRun = await runGoldenSetEvaluation(parsed.data.datasetScope);
    return NextResponse.json({ evaluationRun }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Evaluation operation failed",
      },
      { status: 400 }
    );
  }
}
