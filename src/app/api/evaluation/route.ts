import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const [goldenSetCount, runs, aiLogs] = await Promise.all([
    prisma.goldenSetRecord.count(),
    prisma.evaluationRun.findMany({
      include: { results: true },
      orderBy: { id: "desc" },
      take: 10,
    }),
    prisma.aIInteractionLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return NextResponse.json({
    goldenSetCount,
    evaluationRuns: runs,
    aiInteractionLogs: aiLogs,
  });
}
