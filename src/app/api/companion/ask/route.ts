import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { resolveAuthenticatedHousehold } from "@/services/companion/auth";
import { askHomeCareCompanion } from "@/services/companion/aiCompanion";
import { rateCompanionInteraction } from "@/services/companion/companionService";
import {
  checkSlidingWindowRateLimit,
  parseSafeJsonBody,
  verifySameOriginMutation,
} from "@/services/companion/security";

const AskSchema = z.object({
  question: z.string().min(2).max(1000),
});

const RateSchema = z.object({
  interactionId: z.string().min(1).max(80),
  userRating: z.number().int().min(1).max(5),
  ratingNote: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const interactions = await db.companionInteraction.findMany({
    where: { householdId: household.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ interactions });
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOriginMutation(req);
  if (csrfError) return csrfError;

  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimit = checkSlidingWindowRateLimit(
    `companion_ask:${household.id}`,
    10,
    60_000
  );
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait before submitting another question.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  const bodyResult = await parseSafeJsonBody(req);
  if (!bodyResult.ok) return bodyResult.response;

  try {
    const parsed = AskSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const answer = await askHomeCareCompanion({
      householdId: household.id,
      question: parsed.data.question,
      isDemo: household.isDemo,
    });
    return NextResponse.json(answer, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to process Home Care Companion query" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const csrfError = verifySameOriginMutation(req);
  if (csrfError) return csrfError;

  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyResult = await parseSafeJsonBody(req);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = RateSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid rating payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const updated = await rateCompanionInteraction({
    householdId: household.id,
    ...parsed.data,
  });
  if (!updated) {
    return NextResponse.json(
      { error: "Interaction not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ interaction: updated });
}
