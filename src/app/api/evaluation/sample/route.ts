import { NextResponse } from "next/server";
import { getStratifiedValidationSample } from "@/services/validationSample";

export async function GET() {
  try {
    const result = await getStratifiedValidationSample();
    return NextResponse.json(result);
  } catch (err) {
    console.error("Error generating stratified validation sample:", err);
    return NextResponse.json(
      { error: "Failed to load stratified validation sample" },
      { status: 500 }
    );
  }
}
