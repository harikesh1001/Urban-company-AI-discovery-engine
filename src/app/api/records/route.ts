import { NextRequest, NextResponse } from "next/server";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { ManualFeedbackInputSchema } from "@/lib/schemas";
import { ingestFeedbackBatch } from "@/services/ingestion";
import { listEvidenceRecords } from "@/services/research";
import type { SourceKey } from "@/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const records = await listEvidenceRecords({
    provenanceTier: searchParams.get("provenanceTier") ?? undefined,
    domainScope: searchParams.get("domainScope") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 50,
  });

  return NextResponse.json({ records });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const body = await request.json();
  const parsed = ManualFeedbackInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const sourceKey = parsed.data.sourceKey as SourceKey;
  const result = await ingestFeedbackBatch(
    [
      {
        sourceKey,
        rawText: parsed.data.rawContent,
        sourceUrl: parsed.data.sourceUrl || null,
        authorHandle: parsed.data.authorHandle ?? null,
        publishedAt: parsed.data.publishedAt ?? null,
        accessedAt: parsed.data.accessedAt ?? null,
        contextNote: parsed.data.contextNote ?? null,
        manuallyInspected: parsed.data.manuallyInspected ?? false,
        provenanceTier: parsed.data.provenanceTier,
        externalId: parsed.data.externalRecordId ?? null,
        domainScope: parsed.data.domainScopeHint,
      },
    ],
    {
      sourceKey,
      provenanceTier: parsed.data.provenanceTier,
    }
  );

  return NextResponse.json({ result }, { status: 201 });
}
