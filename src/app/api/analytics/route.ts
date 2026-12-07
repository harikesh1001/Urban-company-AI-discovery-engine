import { NextResponse } from "next/server";
import { getEvidenceFunnelAnalytics } from "@/services/analytics";

export async function GET() {
  try {
    const analytics = await getEvidenceFunnelAnalytics();
    return NextResponse.json(
      { analytics },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to compute funnel analytics",
      },
      { status: 500 }
    );
  }
}
