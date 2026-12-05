import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { blockIfReadOnlyPublicMode } from "@/lib/api-guard";
import { submitHumanReview } from "@/services/research";

const BulkReviewSchema = z.object({
  classificationIds: z.array(z.string().min(1)).min(1).max(25),
  reviewerName: z.string().min(2),
  decision: z.enum([
    "APPROVED_AS_IS",
    "REVISED_WITH_CORRECTIONS",
    "REJECTED_OVERREACH",
    "FLAGGED_UNCERTAIN",
  ]),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const blocked = blockIfReadOnlyPublicMode();
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const parsed = BulkReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bulk review payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const results = [];
    for (const classificationId of parsed.data.classificationIds) {
      const review = await submitHumanReview({
        classificationId,
        reviewerName: parsed.data.reviewerName,
        decision: parsed.data.decision,
        notes: parsed.data.notes,
      });
      results.push(review.id);
    }

    return NextResponse.json(
      { reviewedCount: results.length, reviewIds: results },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Bulk review submission failed",
      },
      { status: 400 }
    );
  }
}
