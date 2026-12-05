import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  attachSessionCookie,
  clearSessionCookie,
  resolveAuthenticatedHousehold,
  revokeHouseholdSession,
} from "@/services/companion/auth";
import {
  createHouseholdProfile,
  getHouseholdDashboardData,
  seedSyntheticDemoHousehold,
} from "@/services/companion/companionService";
import {
  parseSafeJsonBody,
  verifySameOriginMutation,
} from "@/services/companion/security";

const CreateProfileSchema = z.object({
  mode: z.enum(["create", "demo"]).optional().default("create"),
  displayName: z.string().min(1).max(80).optional(),
  city: z.string().max(80).optional(),
  homeSize: z.string().max(80).optional(),
  householdType: z.string().max(80).optional(),
  aiConsentAccepted: z.boolean().optional(),
  demoScenarioKey: z.string().max(80).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const household = await resolveAuthenticatedHousehold(req);
    if (!household) {
      return NextResponse.json({ authenticated: false, dashboard: null });
    }
    const recordVisit =
      req.nextUrl.searchParams.get("recordVisit") === "true";
    const dashboard = await getHouseholdDashboardData(household.id, {
      recordReturnVisit: recordVisit,
    });
    return NextResponse.json({ authenticated: true, dashboard });
  } catch {
    return NextResponse.json(
      { error: "Unable to load household profile" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const csrfError = verifySameOriginMutation(req);
  if (csrfError) return csrfError;

  const bodyResult = await parseSafeJsonBody(req);
  if (!bodyResult.ok) return bodyResult.response;

  try {
    const parsed = CreateProfileSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile payload", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    if (parsed.data.mode === "demo") {
      const { profile, rawToken } = await seedSyntheticDemoHousehold(
        parsed.data.demoScenarioKey || "SYNTHETIC_DEMO_HOUSEHOLD"
      );
      const dashboard = await getHouseholdDashboardData(profile.id);
      const res = NextResponse.json(
        { authenticated: true, dashboard },
        { status: 201 }
      );
      attachSessionCookie(res, rawToken);
      return res;
    }

    if (!parsed.data.displayName?.trim()) {
      return NextResponse.json(
        { error: "displayName is required to create a household profile" },
        { status: 400 }
      );
    }
    if (parsed.data.aiConsentAccepted !== true) {
      return NextResponse.json(
        {
          error:
            "Please review and accept the transparent data & AI usage disclosure to continue.",
        },
        { status: 400 }
      );
    }

    const { profile, rawToken } = await createHouseholdProfile({
      displayName: parsed.data.displayName,
      city: parsed.data.city,
      homeSize: parsed.data.homeSize,
      householdType: parsed.data.householdType,
      aiConsentAccepted: true,
    });

    const dashboard = await getHouseholdDashboardData(profile.id);
    const res = NextResponse.json(
      { authenticated: true, dashboard },
      { status: 201 }
    );
    attachSessionCookie(res, rawToken);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to create household profile" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const csrfError = verifySameOriginMutation(req);
  if (csrfError) return csrfError;

  try {
    const household = await resolveAuthenticatedHousehold(req);
    if (household) {
      await revokeHouseholdSession(household.id);
    }
  } catch {
    // Always clear cookie even if DB revocation fails
  }

  const res = NextResponse.json({ authenticated: false, signedOut: true });
  clearSessionCookie(res);
  return res;
}
