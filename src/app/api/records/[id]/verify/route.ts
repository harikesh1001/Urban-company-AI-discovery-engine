import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { ProvenanceTierEnum } from "@/lib/schemas";
import { verifyRecordProvenance } from "@/services/research";

const VerifySchema = z.object({
  provenanceTier: ProvenanceTierEnum,
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = VerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid provenance tier", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await verifyRecordProvenance(id, parsed.data.provenanceTier);
  return NextResponse.json({ record: updated });
}
