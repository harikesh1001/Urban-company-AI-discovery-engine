import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { createResearchTheme } from "@/services/research";

const ThemeCreateSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  epistemicStatus: z.enum(["EXPLORATORY_DISCOVERY", "VALIDATED_RESEARCH"]),
  evidenceLinks: z
    .array(
      z.object({
        sourceOccurrenceId: z.string().min(1),
        stance: z.enum(["SUPPORTING", "COUNTEREVIDENCE", "CONTEXTUAL"]),
        rationale: z.string().optional(),
      })
    )
    .min(1),
});

export async function GET() {
  const themes = await prisma.researchTheme.findMany({
    include: {
      versions: { orderBy: { versionNumber: "desc" } },
    },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ themes });
}

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const body = await request.json();
  const parsed = ThemeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const theme = await createResearchTheme(parsed.data);
  return NextResponse.json({ theme }, { status: 201 });
}
