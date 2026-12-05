import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveAuthenticatedHousehold } from "@/services/companion/auth";
import {
  getCompanionAnalyticsSummary,
  logProductAnalyticsEvent,
} from "@/services/companion/companionService";
import {
  parseSafeJsonBody,
  verifySameOriginMutation,
} from "@/services/companion/security";

const LogEventSchema = z.object({
  eventName: z.enum([
    "PROFILE_CREATED",
    "SERVICE_ADDED",
    "SERVICE_REVISITED",
    "CHECKLIST_OPENED",
    "CHECKLIST_COMPLETED",
    "AI_QUESTION_SUBMITTED",
    "AI_ANSWER_RATED",
    "FUTURE_NEED_CREATED",
    "FUTURE_NEED_DISMISSED",
    "RETURN_VISIT",
  ]),
  metadata: z.record(z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await getCompanionAnalyticsSummary(household.id);
  return NextResponse.json(summary);
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOriginMutation(req);
  if (csrfError) return csrfError;

  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyResult = await parseSafeJsonBody(req);
  if (!bodyResult.ok) return bodyResult.response;

  const parsed = LogEventSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid analytics event", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const event = await logProductAnalyticsEvent({
    householdId: household.id,
    eventName: parsed.data.eventName,
    metadata: parsed.data.metadata,
    isDemo: household.isDemo,
    eventOrigin: household.isDemo ? "DEMO" : "REAL_USER",
  });
  return NextResponse.json({ event }, { status: 201 });
}
