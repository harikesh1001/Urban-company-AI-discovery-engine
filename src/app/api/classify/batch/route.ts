import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { runClassificationBatch } from "@/services/classification";

const BatchSchema = z.object({
  batchSize: z.number().int().min(1).max(100).default(25),
  dryRun: z.boolean().default(true),
});

export async function GET() {
  try {
    const preview = await runClassificationBatch({ batchSize: 100, dryRun: true });
    return NextResponse.json({ preview });
  } catch {
    return NextResponse.json(
      { error: "Unable to compute classification batch preview" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const parsed = BatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid batch request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const result = await runClassificationBatch(parsed.data);
    return NextResponse.json({ result }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Batch classification failed" },
      { status: 500 }
    );
  }
}
