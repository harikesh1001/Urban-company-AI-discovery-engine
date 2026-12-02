import { GoogleGenAI } from "@google/genai";
import { prisma } from "@/lib/db";
import { getConfiguredGeminiModel } from "@/services/classification";

export interface CopilotCitation {
  sourceRecordId: string;
  sourceOccurrenceId: string;
  sourceKey: string;
  sourceUrl: string | null;
  provenanceTier: string;
  domainScope: string;
  excerpt: string;
  stance: "SUPPORTING" | "COUNTEREVIDENCE";
}

export interface CopilotAnswer {
  question: string;
  sufficientEvidence: boolean;
  sampleSize: number;
  directObservations: CopilotCitation[];
  counterevidence: CopilotCitation[];
  interpretation: string;
  limitations: string[];
  modelUsed: string;
}

export function buildDeterministicCopilotSynthesis(
  question: string,
  records: Array<{
    id: string;
    sanitizedContent: string;
    provenanceTier: string;
    domainScope: string;
    occurrences: Array<{
      id: string;
      sourceUrl: string | null;
      source: { sourceKey: string };
    }>;
    evidenceSpans: Array<{ exactText: string; spanType: string }>;
  }>
): CopilotAnswer {
  const supporting: CopilotCitation[] = [];
  const counterevidence: CopilotCitation[] = [];

  for (const rec of records) {
    const occ = rec.occurrences[0];
    if (!occ) continue;
    const isPraiseOrCounter = rec.evidenceSpans.some(
      (s) => s.spanType === "PRAISE" || s.spanType === "COUNTEREVIDENCE_CONTEXT"
    );
    const excerpt =
      rec.evidenceSpans[0]?.exactText ?? rec.sanitizedContent.slice(0, 180);

    const citation: CopilotCitation = {
      sourceRecordId: rec.id,
      sourceOccurrenceId: occ.id,
      sourceKey: occ.source.sourceKey,
      sourceUrl: occ.sourceUrl,
      provenanceTier: rec.provenanceTier,
      domainScope: rec.domainScope,
      excerpt,
      stance: isPraiseOrCounter ? "COUNTEREVIDENCE" : "SUPPORTING",
    };

    if (isPraiseOrCounter) {
      counterevidence.push(citation);
    } else {
      supporting.push(citation);
    }
  }

  const sampleSize = records.length;
  const sufficientEvidence = sampleSize > 0;

  return {
    question,
    sufficientEvidence,
    sampleSize,
    directObservations: supporting.slice(0, 8),
    counterevidence: counterevidence.slice(0, 5),
    interpretation: sufficientEvidence
      ? `Based on ${sampleSize} researcher-verified empirical record(s) (${supporting.length} friction/need observations, ${counterevidence.length} praise/counterevidence observations), findings are strictly limited to the cited excerpts above. No population-wide 90-day cohort rate is inferred.`
      : "Insufficient verified empirical evidence in the database to answer this question. Only VERIFIED_PUBLIC and GENUINE_INTERVIEW_NOTE records are eligible; unverified candidates and synthetic test fixtures are excluded.",
    limitations: [
      `Eligible verified empirical sample size: n=${sampleSize}.`,
      "Public reviews and small interview samples cannot establish actual 90-day cohort repeat rates unless explicitly reported.",
      "SYNTHETIC_TEST_FIXTURE, RECONSTRUCTED_EXAMPLE, and UNVERIFIED_PUBLIC_CANDIDATE records are excluded.",
    ],
    modelUsed: "deterministic-grounded-copilot-v1",
  };
}

export async function queryReadOnlyResearchCopilot(
  question: string
): Promise<CopilotAnswer> {
  const tokens = question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !["what", "which", "when", "where", "does", "with", "that", "this", "from", "have", "about", "urban", "company"].includes(t));

  // Strictly query ONLY verified empirical records (never synthetic or unverified)
  const verifiedRecords = await prisma.sourceRecord.findMany({
    where: {
      provenanceTier: { in: ["VERIFIED_PUBLIC", "GENUINE_INTERVIEW_NOTE"] },
      isExcludedFromAnalysis: false,
      isTombstoned: false,
    },
    include: {
      occurrences: {
        include: { source: true },
        take: 1,
      },
      evidenceSpans: true,
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  // Rank by keyword overlap if query has specific terms, otherwise return latest verified records
  const scored = verifiedRecords
    .map((r) => {
      const lower = r.sanitizedContent.toLowerCase();
      const hits = tokens.reduce((acc, tok) => (lower.includes(tok) ? acc + 1 : acc), 0);
      return { record: r, hits };
    })
    .sort((a, b) => b.hits - a.hits);

  const matched =
    tokens.length > 0 && scored.some((s) => s.hits > 0)
      ? scored.filter((s) => s.hits > 0).map((s) => s.record)
      : verifiedRecords;

  const baseAnswer = buildDeterministicCopilotSynthesis(question, matched);

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = getConfiguredGeminiModel();

  if (apiKey && baseAnswer.sampleSize > 0) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const contextLines = [...baseAnswer.directObservations, ...baseAnswer.counterevidence]
        .map(
          (c, idx) =>
            `[${idx + 1}] (${c.stance}, ${c.provenanceTier}, occ=${c.sourceOccurrenceId}): "${c.excerpt}"`
        )
        .join("\n");

      const res = await ai.models.generateContent({
        model,
        contents: `You are a read-only Urban Company product discovery research assistant.
Answer the question using ONLY the cited empirical evidence below.
Rules:
- Separate direct observation from interpretation.
- Cite [index] markers for every factual claim.
- Surface counterevidence if present.
- Do NOT invent personas, statistics, or root causes. Do NOT infer 90-day cohort repeat/churn from silence.
Question: ${question}
Evidence (n=${baseAnswer.sampleSize}):
${contextLines}`,
        config: { temperature: 0.2 },
      });

      if (res.text?.trim()) {
        baseAnswer.interpretation = res.text.trim();
        baseAnswer.modelUsed = model;
      }
    } catch {
      // Keep deterministic grounded synthesis on API error
    }
  }

  return baseAnswer;
}
