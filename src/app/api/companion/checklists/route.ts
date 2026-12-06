import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { resolveAuthenticatedHousehold } from "@/services/companion/auth";
import {
  createCustomChecklistItem,
  toggleCareChecklistItem,
  VALID_COMPANION_CATEGORIES,
} from "@/services/companion/companionService";
import {
  parseSafeJsonBody,
  verifySameOriginMutation,
} from "@/services/companion/security";

const ToggleSchema = z.object({
  id: z.string().min(1).max(80),
  isCompleted: z.boolean().optional(),
  title: z.string().min(2).max(160).optional(),
  guidanceText: z.string().min(3).max(1000).optional(),
});

const CreateChecklistSchema = z.object({
  serviceRecordId: z.string().max(80).optional(),
  category: z.enum(VALID_COMPANION_CATEGORIES),
  title: z.string().min(2).max(160),
  guidanceText: z.string().min(3).max(1000),
});

export async function GET(req: NextRequest) {
  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const checklistItems = await db.careChecklistItem.findMany({
    where: { householdId: household.id },
    orderBy: [{ isCompleted: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ checklistItems });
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

  const parsed = CreateChecklistSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid checklist payload", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const created = await createCustomChecklistItem({
    householdId: household.id,
    ...parsed.data,
    isDemo: household.isDemo,
  });
  if (!created) {
    return NextResponse.json(
      { error: "Referenced service record not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ item: created }, { status: 201 });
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

  const parsed = ToggleSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid checklist toggle", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  if (parsed.data.title !== undefined || parsed.data.guidanceText !== undefined) {
    const existing = await db.careChecklistItem.findFirst({
      where: { id: parsed.data.id, householdId: household.id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Checklist item not found for this household" },
        { status: 404 }
      );
    }
    const updated = await db.careChecklistItem.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.guidanceText !== undefined
          ? { guidanceText: parsed.data.guidanceText }
          : {}),
        ...(parsed.data.isCompleted !== undefined
          ? {
              isCompleted: parsed.data.isCompleted,
              completedAt: parsed.data.isCompleted ? new Date() : null,
            }
          : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  const updated = await toggleCareChecklistItem({
    householdId: household.id,
    checklistId: parsed.data.id,
    isCompleted: Boolean(parsed.data.isCompleted),
  });
  if (!updated) {
    return NextResponse.json(
      { error: "Checklist item not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ item: updated });
}
