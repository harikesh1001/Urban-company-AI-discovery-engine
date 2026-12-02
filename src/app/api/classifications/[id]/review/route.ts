import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { submitHumanReview } from "@/services/research";

const ReviewSchema = z.object({
  reviewerName: z.string().min(2),
  decision: z.enum(["APPROVED", "CORRECTED", "REJECTED"]),
  correctedDomainScope: z.string().optional(),
  correctedAspectTagsJson: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const review = await submitHumanReview({
    classificationId: id,
    ...parsed.data,
  });

  return NextResponse.json({ review }, { status: 201 });
}
