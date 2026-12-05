import { NextResponse } from "next/server";
import { getCustomerJourneyIntelligence } from "@/services/journeyIntelligence";

export async function GET() {
  try {
    const journey = await getCustomerJourneyIntelligence();
    return NextResponse.json({ journey });
  } catch {
    return NextResponse.json(
      { error: "Unable to compute Customer Journey Intelligence" },
      { status: 500 }
    );
  }
}
