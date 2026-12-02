import { NextResponse } from "next/server";

export function isReadOnlyPublicMode(): boolean {
  return process.env.READ_ONLY_PUBLIC_MODE === "true";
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
