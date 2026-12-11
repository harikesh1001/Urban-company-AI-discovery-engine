import { NextResponse } from "next/server";

export function isReadOnlyPublicMode(): boolean {
  if (process.env.READ_ONLY_PUBLIC_MODE === "true") return true;
  if (process.env.READ_ONLY_PUBLIC_MODE === "false") return false;
  // Fail-safe: default to read-only in production or Vercel deployments unless explicitly set to "false"
  return process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
}

export function blockIfReadOnlyPublicMode(): NextResponse | null {
  if (isReadOnlyPublicMode()) {
    return NextResponse.json(
      {
        error: "Write operations are disabled in READ_ONLY_PUBLIC_MODE.",
        code: "READ_ONLY_PUBLIC_MODE",
      },
      { status: 403 }
    );
  }
  return null;
}
