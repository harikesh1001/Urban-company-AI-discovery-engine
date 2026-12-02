import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryReadOnlyResearchCopilot } from "@/services/copilot";

const CopilotRequestSchema = z.object({
  question: z.string().min(5, "Please enter a research question (min 5 characters).").max(500),
});

// Read-only research assistant: permitted in READ_ONLY_PUBLIC_MODE as it performs zero mutations.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = CopilotRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const answer = await queryReadOnlyResearchCopilot(parsed.data.question);
    return NextResponse.json({ answer });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Copilot query failed" },
      { status: 500 }
    );
  }
}
