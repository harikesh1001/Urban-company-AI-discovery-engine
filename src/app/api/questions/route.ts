import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { getOrComputeCached, invalidateCacheKey } from "@/lib/ttlCache";

const QuestionCreateSchema = z.object({
  questionText: z.string().min(10),
  rationale: z.string().optional(),
  status: z.enum(["OPEN", "INVESTIGATING", "ANSWERED"]).default("OPEN"),
});

export async function GET() {
  const questions = await getOrComputeCached("questions:list:v1", 300_000, () =>
    prisma.researchQuestion.findMany({
      orderBy: { createdAt: "desc" },
    })
  );
  return NextResponse.json(
    { questions },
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

  const body = await request.json();
  const parsed = QuestionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const question = await prisma.researchQuestion.create({
    data: {
      questionText: parsed.data.questionText,
      evidenceStatus: parsed.data.status,
    },
  });
  invalidateCacheKey("questions:list:v1");
  return NextResponse.json({ question }, { status: 201 });
}
