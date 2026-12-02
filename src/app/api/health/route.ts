import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isReadOnlyPublicMode } from "@/lib/api-guard";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      database: "connected",
      readOnlyPublicMode: isReadOnlyPublicMode(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
