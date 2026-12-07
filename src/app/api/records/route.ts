import { NextRequest, NextResponse } from "next/server";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { ManualFeedbackInputSchema } from "@/lib/schemas";
import { getOrComputeCached } from "@/lib/ttlCache";
import { ingestFeedbackBatch } from "@/services/ingestion";
import { countEvidenceRecords, listEvidenceRecords } from "@/services/research";
import type { SourceKey } from "@/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = searchParams.get("page") ? Math.max(1, Number(searchParams.get("page"))) : 1;
  const pageSize = searchParams.get("limit")
    ? Math.min(100, Math.max(1, Number(searchParams.get("limit"))))
    : 25;
  const hasClassParam = searchParams.get("hasClassification");
  const hasClassification =
    hasClassParam === "true"
      ? true
      : hasClassParam === "false"
        ? false
        : undefined;

  const eligParam = searchParams.get("eligibility");
  const eligibility: "ELIGIBLE" | "EXCLUDED" | undefined =
    eligParam === "ELIGIBLE" || eligParam === "EXCLUDED" ? eligParam : undefined;
  const sortParam = searchParams.get("sortBy");
  const sortBy: "newest" | "oldest" = sortParam === "oldest" ? "oldest" : "newest";

  const filters = {
    provenanceTier: searchParams.get("provenanceTier") || undefined,
    domainScope: searchParams.get("domainScope") || undefined,
    sourceKey: searchParams.get("sourceKey") || undefined,
    hasClassification,
    reviewStatus: searchParams.get("reviewStatus") || undefined,
    eligibility,
    serviceCategory: searchParams.get("serviceCategory") || undefined,
    frictionCategory: searchParams.get("frictionCategory") || undefined,
    sentiment: searchParams.get("sentiment") || undefined,
    journeyStage: searchParams.get("journeyStage") || undefined,
    year: searchParams.get("year") || undefined,
    month: searchParams.get("month") || undefined,
    sortBy: sortBy as "newest" | "oldest",
    search: searchParams.get("search") || undefined,
  };

  const cacheKey = `records:list:v1:${searchParams.toString()}`;
  const payload = await getOrComputeCached(cacheKey, 120_000, async () => {
    const [records, totalCount] = await Promise.all([
      listEvidenceRecords({ ...filters, page, limit: pageSize }),
      countEvidenceRecords(filters),
    ]);

    return {
      records,
      totalCount,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    };
  });

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
    },
  });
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
