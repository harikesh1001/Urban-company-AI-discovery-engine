import { NextResponse } from "next/server";
import { getCustomerJourneyIntelligence } from "@/services/journeyIntelligence";

export async function GET() {
  try {
    const journey = await getCustomerJourneyIntelligence();
    return NextResponse.json(
      { journey },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to compute Customer Journey Intelligence" },
      { status: 500 }
    );
  }
}
