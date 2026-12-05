import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { resolveAuthenticatedHousehold } from "@/services/companion/auth";
import {
  createNextNeedPlan,
  deleteNextNeedPlan,
  updateNextNeedPlan,
  VALID_COMPANION_CATEGORIES,
} from "@/services/companion/companionService";
import {
  parseSafeJsonBody,
  verifySameOriginMutation,
} from "@/services/companion/security";

const CreatePlanSchema = z.object({
  serviceRecordId: z.string().max(80).optional(),
  category: z.enum(VALID_COMPANION_CATEGORIES),
  title: z.string().min(2).max(160),
  plannedDate: z.string().min(4).max(40),
  reminderNote: z.string().max(600).optional(),
});

const UpdatePlanSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(2).max(160).optional(),
  plannedDate: z.string().min(4).max(40).optional(),
  reminderNote: z.string().max(600).optional(),
  status: z.enum(["PLANNED", "COMPLETED", "DISMISSED"]).optional(),
});

export async function GET(req: NextRequest) {
  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const nextNeeds = await db.nextNeedPlan.findMany({
    where: { householdId: household.id },
    orderBy: [{ status: "asc" }, { plannedDate: "asc" }],
  });
  return NextResponse.json({ nextNeeds });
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

  const parsed = CreatePlanSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid planner item", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const plan = await createNextNeedPlan({
    householdId: household.id,
    ...parsed.data,
    isDemo: household.isDemo,
  });
  if (!plan) {
    return NextResponse.json(
      { error: "Referenced service record not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ plan }, { status: 201 });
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

  const parsed = UpdatePlanSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid planner update", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const { id, ...rest } = parsed.data;
  const updated = await updateNextNeedPlan({
    householdId: household.id,
    planId: id,
    ...rest,
  });
  if (!updated) {
    return NextResponse.json(
      { error: "Planner item not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ plan: updated });
}

export async function DELETE(req: NextRequest) {
  const csrfError = verifySameOriginMutation(req);
  if (csrfError) return csrfError;

  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "Missing or invalid id" }, { status: 400 });
  }
  const deleted = await deleteNextNeedPlan(household.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Planner item not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ deleted: true });
}
