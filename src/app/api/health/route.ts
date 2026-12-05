import { NextResponse } from "next/server";
import { checkDatabaseHealthWithRetry } from "@/lib/db";
import { isReadOnlyPublicMode } from "@/lib/api-guard";

export async function GET() {
  try {
    const result = await checkDatabaseHealthWithRetry({
      maxAttempts: 3,
      baseDelayMs: 150,
    });
    return NextResponse.json({
      status: "ok",
      database: "connected",
      attempts: result.attempts,
      readOnlyPublicMode: isReadOnlyPublicMode(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
      },
      { status: 500 }
    );
  }
}
