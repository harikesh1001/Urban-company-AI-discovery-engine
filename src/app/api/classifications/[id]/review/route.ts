import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { submitHumanReview } from "@/services/research";

const ReviewSchema = z.object({
  reviewerName: z.string().min(2),
  decision: z.enum([
    "APPROVED_AS_IS",
    "REVISED_WITH_CORRECTIONS",
    "REJECTED_OVERREACH",
    "FLAGGED_UNCERTAIN",
    "APPROVED",
    "CORRECTED",
    "REJECTED",
  ]),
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

  try {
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
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Review submission failed" },
      { status: 400 }
    );
  }
}
