import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockStore, resetStore } = vi.hoisted(() => {
  const store = {
    records: [] as any[],
    classifications: [] as any[],
    spans: [] as any[],
    aiLogs: [] as any[],
  };
  const reset = () => {
    store.records.length = 0;
    store.classifications.length = 0;
    store.spans.length = 0;
    store.aiLogs.length = 0;
  };
  return { mockStore: store, resetStore: reset };
});

vi.mock("@/lib/db", () => {
  let seq = 1;
  const uid = (p: string) => `${p}_${seq++}`;
  const db: any = {
    sourceRecord: {
      count: async ({ where }: any = {}) => {
        return mockStore.records.filter((r) => {
          if (where?.provenanceTier?.not && r.provenanceTier === where.provenanceTier.not)
            return false;
          if (where?.isExcludedFromAnalysis === false && r.isExcludedFromAnalysis)
            return false;
          if (where?.isTombstoned === false && r.isTombstoned) return false;
          return true;
        }).length;
      },
      findMany: async ({ where, take }: any = {}) => {
        return mockStore.records
          .filter((r) => {
            if (where?.provenanceTier?.not && r.provenanceTier === where.provenanceTier.not)
              return false;
            if (where?.isExcludedFromAnalysis === false && r.isExcludedFromAnalysis)
              return false;
            if (where?.isTombstoned === false && r.isTombstoned) return false;
            if (where?.isDuplicate === false && r.isDuplicate) return false;
            if (where?.classifications?.none) {
              const ver = where.classifications.none.classificationVersion;
              if (
                mockStore.classifications.some(
                  (c) => c.sourceRecordId === r.id && c.classificationVersion === ver
                )
              ) {
                return false;
              }
            }
            return true;
          })
          .slice(0, take ?? 500);
      },
    },
    aIClassification: {
      count: async () => mockStore.classifications.length,
      findMany: async () =>
        mockStore.classifications.map((c) => {
          const rec = mockStore.records.find((r) => r.id === c.sourceRecordId);
          return {
            ...c,
            sourceRecord: {
              ...rec,
              occurrences: [{ id: `occ_${c.sourceRecordId}`, source: { sourceKey: "GOOGLE_PLAY" } }],
              evidenceSpans: mockStore.spans.filter((s) => s.classificationId === c.id),
            },
          };
        }),
      findFirst: async ({ where }: any) =>
        mockStore.classifications.find(
          (c) =>
            c.sourceRecordId === where.sourceRecordId &&
            c.classificationVersion === where.classificationVersion
        ) ?? null,
      create: async ({ data }: any) => {
        const row = { id: uid("cls"), ...data, createdAt: new Date() };
        mockStore.classifications.push(row);
        return row;
      },
    },
    evidenceSpan: {
      createMany: async ({ data }: any) => {
        const rows = (data as any[]).map((d) => ({ id: uid("sp"), ...d }));
        mockStore.spans.push(...rows);
        return { count: rows.length };
      },
    },
    aIInteractionLog: {
      create: async ({ data }: any) => {
        const row = { id: uid("log"), ...data };
        mockStore.aiLogs.push(row);
        return row;
      },
    },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(db),
  };
  return { db, prisma: db };
});

import {
  classifyOfflineHeuristic,
  OFFLINE_CLASSIFICATION_SOURCE,
  OFFLINE_CLASSIFIER_VERSION,
  runOfflineHeuristicBatch,
} from "@/services/offlineClassifier";
import { extractValidatedSpans } from "@/services/classification";
import { SYNTHETIC_SCENARIO_LIBRARY } from "@/services/syntheticScenarios";
import { getEvidenceLedDiscoverySynthesis } from "@/services/discoverySynthesis";

describe("Zero-Cost Offline Heuristic Classifier", () => {
  beforeEach(() => {
    resetStore();
  });

  it("extracts exact verbatim spans and character offsets for multi-label mixed feedback", () => {
    const text =
      "AC gas refill technician was polite and on time. However, bathroom cleaning missed grout corners and extra charge was demanded.";
    const { output, metadata } = classifyOfflineHeuristic(text);

    expect(metadata.provenance).toBe(OFFLINE_CLASSIFICATION_SOURCE);
    expect(metadata.classifierVersion).toBe(OFFLINE_CLASSIFIER_VERSION);
    expect(output.confidenceScore).toBeNull();
    expect(output.uncertaintyFlag).toBe("CONTRADICTORY_EVIDENCE");
    expect(output.aspectTags.length).toBeGreaterThanOrEqual(2);
    expect(output.aspectTags.some((t) => t.aspectSentiment === "POSITIVE")).toBe(true);
    expect(output.aspectTags.some((t) => t.aspectSentiment === "NEGATIVE")).toBe(true);
    expect(output.aspectTags.some((t) => t.serviceCategory === "AC_APPLIANCE")).toBe(true);
    expect(output.aspectTags.some((t) => t.serviceCategory === "HOME_CLEANING")).toBe(true);

    const verified = extractValidatedSpans(text, output.evidenceSpans);
    expect(verified.length).toBeGreaterThanOrEqual(2);
    for (const sp of verified) {
      expect(text.slice(sp.startOffset, sp.endOffset)).toBe(sp.exactText);
    }
  });

  it("handles positive, negative, and unknown/abstention inputs without inferring demographics", () => {
    const pos = classifyOfflineHeuristic(
      "Urban Company salon facial was hygienic, courteous, and right on time."
    );
    expect(pos.output.aspectTags[0].aspectSentiment).toBe("POSITIVE");
    expect(pos.output.aspectTags[0].serviceCategory).toBe("SALON_SPA");

    const neg = classifyOfflineHeuristic(
      "Plumber arrived 2 hours late and refused refund via customer care. Never again."
    );
    expect(neg.output.aspectTags.some((t) => t.aspectSentiment === "NEGATIVE")).toBe(true);
    expect(neg.output.reportedRepeatBehavior).toBe("EXPLICIT_NON_RETURN_REPORTED");
    expect(neg.metadata.severity).toBe("HIGH");

    const unk = classifyOfflineHeuristic("ok");
    expect(unk.output.uncertaintyFlag).toBe("INSUFFICIENT_EVIDENCE");
    expect(unk.output.epistemicClaimBasis).toBe("UNKNOWN");
    expect(unk.output.aspectTags[0].aspectSentiment).toBe("NOT_EXPRESSED");
  });

  it("handles positive negation, contrastive statements, negated-negatives, and neutral text accurately", () => {
    const negPhrases = [
      "Service was not good at all.",
      "I am not happy with the AC servicing.",
      "Honestly not satisfied with bathroom cleaning.",
      "Technician was not professional and argued.",
      "Good for nothing, never again.",
    ];
    for (const phrase of negPhrases) {
      const res = classifyOfflineHeuristic(phrase);
      expect(res.output.aspectTags.some((t) => t.aspectSentiment === "NEGATIVE")).toBe(true);
      expect(res.output.aspectTags.some((t) => t.frictionCategory === "NONE_OR_PRAISE")).toBe(
        false
      );
    }

    const contrastive = classifyOfflineHeuristic(
      "Technician was polite, but cleaning was incomplete."
    );
    expect(contrastive.output.uncertaintyFlag).toBe("CONTRADICTORY_EVIDENCE");
    expect(contrastive.output.aspectTags.some((t) => t.aspectSentiment === "POSITIVE")).toBe(
      true
    );
    expect(contrastive.output.aspectTags.some((t) => t.aspectSentiment === "NEGATIVE")).toBe(
      true
    );

    const negatedNeg = classifyOfflineHeuristic(
      "Not a single issue, no delay and service was great."
    );
    expect(negatedNeg.output.aspectTags.some((t) => t.aspectSentiment === "NEGATIVE")).toBe(
      false
    );
    expect(negatedNeg.output.aspectTags.some((t) => t.aspectSentiment === "POSITIVE")).toBe(
      true
    );

    const neutral = classifyOfflineHeuristic("Average AC service, nothing special to note.");
    expect(neutral.output.aspectTags[0].aspectSentiment).toBe("NEUTRAL");
    expect(neutral.output.aspectTags[0].frictionCategory).toBe("OTHER_UNCATEGORIZED");
  });

  it("persists OFFLINE_HEURISTIC provenance, excludes synthetic fixtures, and prevents duplicates", async () => {
    mockStore.records.push(
      {
        id: "rec-real-1",
        provenanceTier: "VERIFIED_PUBLIC",
        isExcludedFromAnalysis: false,
        isTombstoned: false,
        isDuplicate: false,
        sanitizedContent: "AC servicing was great and technician was punctual.",
      },
      {
        id: "rec-syn-1",
        provenanceTier: "SYNTHETIC_TEST_FIXTURE",
        isExcludedFromAnalysis: false,
        isTombstoned: false,
        isDuplicate: false,
        sanitizedContent: "Synthetic fixture should never be classified into empirical corpus.",
      }
    );

    const run1 = await runOfflineHeuristicBatch({ batchSize: 10, dryRun: false });
    expect(run1.processedCount).toBe(1);
    expect(run1.failedCount).toBe(0);
    expect(mockStore.classifications).toHaveLength(1);
    expect(mockStore.classifications[0].classificationSource).toBe("OFFLINE_HEURISTIC");
    expect(mockStore.classifications[0].modelIdentifier).toBe(OFFLINE_CLASSIFIER_VERSION);
    expect(mockStore.spans.length).toBeGreaterThan(0);

    // Re-running is idempotent (no duplicate classifications)
    const run2 = await runOfflineHeuristicBatch({ batchSize: 10, dryRun: false });
    expect(run2.processedCount).toBe(0);
    expect(run2.selectedCandidateCount).toBe(0);
    expect(mockStore.classifications).toHaveLength(1);
  });

  it("maintains 12 distinct synthetic scenarios excluded from empirical denominators and traces evidence-to-theme provenance", async () => {
    expect(SYNTHETIC_SCENARIO_LIBRARY).toHaveLength(12);
    for (const s of SYNTHETIC_SCENARIO_LIBRARY) {
      expect(s.provenance).toBe("SYNTHETIC_SCENARIO");
      expect(s.isEmpirical).toBe(false);
      expect(s.excludedFromEmpiricalDenominator).toBe(true);
    }

    mockStore.records.push(
      {
        id: "emp-1",
        provenanceTier: "VERIFIED_PUBLIC",
        isExcludedFromAnalysis: false,
        isTombstoned: false,
        isDuplicate: false,
        sanitizedContent: "AC servicing was delayed by 2 hours and technician demanded extra charge.",
      },
      {
        id: "emp-2",
        provenanceTier: "VERIFIED_PUBLIC",
        isExcludedFromAnalysis: false,
        isTombstoned: false,
        isDuplicate: false,
        sanitizedContent: "Salon facial was neat, polite, and punctual.",
      }
    );

    await runOfflineHeuristicBatch({ batchSize: 10, dryRun: false });
    const synthesis = await getEvidenceLedDiscoverySynthesis();

    expect(synthesis.denominatorUsed).toBe(2);
    expect(synthesis.themes.length).toBeGreaterThanOrEqual(2);
    expect(
      synthesis.themes.some(
        (t) =>
          t.provenanceBreakdown.offlineHeuristic >= 1 &&
          t.evidenceLinks.length >= 1
      )
    ).toBe(true);
    expect(synthesis.opportunityEvaluations).toHaveLength(3);
  });
});
