import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const COMPANION_SESSION_COOKIE = "uc_companion_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function computeSessionExpiryDate(
  fromMs: number = Date.now()
): Date {
  return new Date(fromMs + SESSION_MAX_AGE_SECONDS * 1000);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function extractSessionToken(req: NextRequest): string | null {
  const cookieToken = req.cookies.get(COMPANION_SESSION_COOKIE)?.value?.trim();
  if (cookieToken && cookieToken.length >= 32) {
    return cookieToken;
  }
  const headerToken = req.headers.get("x-companion-session")?.trim();
  if (headerToken && headerToken.length >= 32) {
    return headerToken;
  }
  return null;
}

export function attachSessionCookie(res: NextResponse, rawToken: string): void {
  res.cookies.set(COMPANION_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(COMPANION_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export async function resolveAuthenticatedHousehold(req: NextRequest) {
  const token = extractSessionToken(req);
  if (!token) return null;
  const sessionTokenHash = hashSessionToken(token);
  const household = await db.householdProfile.findUnique({
    where: { sessionTokenHash },
  });
  if (!household) return null;

  // Enforce server-side revocation and expiration
  if (household.revokedAt) return null;
  if (
    household.sessionExpiresAt &&
    new Date(household.sessionExpiresAt).getTime() <= Date.now()
  ) {
    return null;
  }

  return household;
}

export async function revokeHouseholdSession(
  householdId: string
): Promise<void> {
  await db.householdProfile.update({
    where: { id: householdId },
    data: { revokedAt: new Date() },
  });
}
