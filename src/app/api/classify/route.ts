import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { classifySourceRecord } from "@/services/classification";

const ClassifyRequestSchema = z.object({
  sourceRecordId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const parsed = ClassifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const record = await prisma.sourceRecord.findUnique({
      where: { id: parsed.data.sourceRecordId },
    });
    if (!record) {
      return NextResponse.json(
        { error: "SourceRecord not found." },
        { status: 404 }
      );
    }
    if (record.isExcludedFromAnalysis || record.isTombstoned) {
      return NextResponse.json(
        { error: "Record is excluded or tombstoned and ineligible for classification." },
        { status: 422 }
      );
    }

    const result = await classifySourceRecord(record.id);
    return NextResponse.json({ result }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Classification failed" },
      { status: 500 }
    );
  }
}
