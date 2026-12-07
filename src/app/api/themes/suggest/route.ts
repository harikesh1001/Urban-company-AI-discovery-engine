import { NextResponse } from "next/server";
import { getEvidenceLedDiscoverySynthesis } from "@/services/discoverySynthesis";

export async function GET() {
  try {
    const synthesis = await getEvidenceLedDiscoverySynthesis();
    const candidates = synthesis.themes.map((t) => ({
      frictionCategory: t.frictionCategory,
      suggestedTitle: t.title,
      uniqueRecordCount: t.uniqueSupportingRecords,
      denominatorUsed: t.denominatorUsed,
      provenanceBreakdown: t.provenanceBreakdown,
      negativeCount: Math.max(
        0,
        t.uniqueSupportingRecords - t.contradictoryOrPositiveCount
      ),
      positiveCount: t.contradictoryOrPositiveCount,
      observationStatement: t.observationStatement,
      hypothesisStatement: t.hypothesisStatement,
      contradictoryOrPositiveQuotes: t.contradictoryOrPositiveQuotes,
      sampleEvidenceLinks: t.evidenceLinks,
    }));

    return NextResponse.json(
      {
        candidates,
        suggestions: synthesis.themes,
        denominatorUsed: synthesis.denominatorUsed,
        opportunityEvaluations: synthesis.opportunityEvaluations,
        syntheticScenarios: synthesis.syntheticScenarios,
        syntheticDisclaimer: synthesis.syntheticDisclaimer,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (err) {
    console.error("Error generating theme suggestions:", err);
    return NextResponse.json(
      { error: "Failed to generate theme suggestions" },
      { status: 500 }
    );
  }
}
