import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { getOrComputeCached, invalidateCacheKey, invalidateCachePrefix } from "@/lib/ttlCache";
import { createResearchTheme } from "@/services/research";

const EvidenceLinkSchema = z.object({
  evidenceSpanId: z.string().min(1),
  sourceOccurrenceId: z.string().min(1),
  directionOrRole: z
    .enum(["SUPPORTS_THEME", "CONTRADICTS_THEME", "CONTEXTUAL_ONLY"])
    .default("SUPPORTS_THEME"),
  note: z.string().min(1).default("Linked supporting evidence."),
});

const ThemeCreateSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  epistemicStatus: z.enum(["EXPLORATORY_DISCOVERY", "VALIDATED_RESEARCH"]),
  evidenceLinks: z.array(EvidenceLinkSchema).min(1),
});

export async function GET() {
  const themes = await getOrComputeCached("themes:list:v1", 300_000, () =>
    prisma.researchTheme.findMany({
      include: {
        versions: {
          include: {
            themeEvidence: {
              include: {
                evidenceSpan: true,
                sourceOccurrence: { include: { source: true } },
              },
            },
          },
          orderBy: { versionNumber: "desc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    })
  );
  return NextResponse.json(
    { themes },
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
    const parsed = ThemeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const theme = await createResearchTheme(parsed.data);
    invalidateCacheKey("themes:list:v1");
    invalidateCachePrefix("synthesis:");
    invalidateCacheKey("analytics:funnel:v1");
    return NextResponse.json({ theme }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create theme" },
      { status: 400 }
    );
  }
}
