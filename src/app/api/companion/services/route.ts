import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveAuthenticatedHousehold } from "@/services/companion/auth";
import {
  createServiceMemoryRecord,
  deleteServiceMemoryRecord,
  updateServiceMemoryRecord,
  VALID_COMPANION_CATEGORIES,
} from "@/services/companion/companionService";
import {
  isSafeHttpUrl,
  parseSafeJsonBody,
  verifySameOriginMutation,
} from "@/services/companion/security";
import { db } from "@/lib/db";

const SafeUrlSchema = z
  .string()
  .max(500)
  .refine((val) => isSafeHttpUrl(val), {
    message: "referenceUrl must use http:// or https://",
  });

const CreateServiceSchema = z.object({
  category: z.enum(VALID_COMPANION_CATEGORIES),
  title: z.string().min(2).max(160),
  serviceDate: z.string().min(4).max(40),
  providerOrBrand: z.string().max(160).optional(),
  description: z.string().min(3).max(2000),
  customerNotes: z.string().max(2000).optional(),
  referenceUrl: SafeUrlSchema.optional(),
  warrantyTerms: z.string().max(500).optional(),
  warrantyExpiresAt: z.string().max(40).optional(),
});

const UpdateServiceSchema = z.object({
  id: z.string().min(1).max(80),
  category: z.enum(VALID_COMPANION_CATEGORIES).optional(),
  title: z.string().min(2).max(160).optional(),
  serviceDate: z.string().min(4).max(40).optional(),
  providerOrBrand: z.string().max(160).optional(),
  description: z.string().min(3).max(2000).optional(),
  customerNotes: z.string().max(2000).optional(),
  referenceUrl: SafeUrlSchema.optional(),
  warrantyTerms: z.string().max(500).optional(),
  warrantyExpiresAt: z.string().max(40).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const household = await resolveAuthenticatedHousehold(req);
  if (!household) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const records = await db.serviceMemoryRecord.findMany({
    where: { householdId: household.id },
    orderBy: { serviceDate: "desc" },
  });
  return NextResponse.json({ serviceRecords: records });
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

  try {
    const parsed = CreateServiceSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid service record", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await createServiceMemoryRecord({
      householdId: household.id,
      ...parsed.data,
      isDemo: household.isDemo,
    });
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save service record" },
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

  try {
    const parsed = UpdateServiceSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }
    const { id, ...rest } = parsed.data;
    const updated = await updateServiceMemoryRecord({
      householdId: household.id,
      recordId: id,
      ...rest,
    });
    if (!updated) {
      return NextResponse.json(
        { error: "Service record not found for this household" },
        { status: 404 }
      );
    }
    return NextResponse.json({ record: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update service record" },
      { status: 500 }
    );
  }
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
  const deleted = await deleteServiceMemoryRecord(household.id, id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Service record not found for this household" },
      { status: 404 }
    );
  }
  return NextResponse.json({ deleted: true });
}
