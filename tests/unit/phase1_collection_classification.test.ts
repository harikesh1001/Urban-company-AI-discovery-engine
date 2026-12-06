import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockStore = {
  sources: [] as any[],
  runs: [] as any[],
  records: [] as any[],
  occurrences: [] as any[],
  classifications: [] as any[],
  spans: [] as any[],
  aiLogs: [] as any[],
  reviews: [] as any[],
};

let seq = 1;
const uid = (p: string) => `${p}_${seq++}`;

vi.mock("@/lib/db", () => {
  const db: any = {
    source: {
      upsert: async ({ where, create }: any) => {
        let s = mockStore.sources.find((x) => x.sourceKey === where.sourceKey);
        if (!s) {
          s = { id: uid("src"), ...create };
          mockStore.sources.push(s);
        }
        return s;
      },
    },
    sourceCollectionRun: {
      create: async ({ data }: any) => {
        const r = { id: uid("run"), ...data, startedAt: new Date() };
        mockStore.runs.push(r);
        return r;
      },
      update: async ({ where, data }: any) => {
        const idx = mockStore.runs.findIndex((r) => r.id === where.id);
        mockStore.runs[idx] = { ...mockStore.runs[idx], ...data };
        return mockStore.runs[idx];
      },
    },
    sourceRecord: {
      findMany: async ({ where, take }: any) => {
        let items = [...mockStore.records];
        if (where?.contentHash?.in) {
          items = items.filter((r) => where.contentHash.in.includes(r.contentHash));
        }
        if (where?.classifications?.none) {
          items = items.filter(
            (r) => !mockStore.classifications.some((c) => c.sourceRecordId === r.id)
          );
        }
        if (take) items = items.slice(0, take);
        return items;
      },
      findUniqueOrThrow: async ({ where }: any) => {
        const r = mockStore.records.find((x) => x.id === where.id);
        if (!r) throw new Error("Not found");
        return r;
      },
      count: async () => mockStore.records.length,
      createMany: async ({ data }: any) => {
        for (const row of data) {
          mockStore.records.push({ id: uid("rec"), ...row, createdAt: new Date() });
        }
        return { count: data.length };
      },
      updateMany: async () => ({ count: 0 }),
    },
    sourceOccurrence: {
      createMany: async ({ data }: any) => {
        for (const row of data) {
          mockStore.occurrences.push({ id: uid("occ"), ...row });
        }
        return { count: data.length };
      },
      findMany: async ({ where }: any) => {
        return mockStore.occurrences.filter((o) =>
          where?.collectionRunId ? o.collectionRunId === where.collectionRunId : true
        );
      },
    },
    aIClassification: {
      findFirst: async ({ where }: any) => {
        const found = mockStore.classifications.find(
          (c) => c.sourceRecordId === where.sourceRecordId
        );
        if (!found) return null;
        return {
          ...found,
          evidenceSpans: mockStore.spans.filter((s) => s.classificationId === found.id),
        };
      },
      findUniqueOrThrow: async ({ where }: any) => {
        const found = mockStore.classifications.find((c) => c.id === where.id);
        if (!found) throw new Error("Not found");
        return found;
      },
      count: async () => mockStore.classifications.length,
      create: async ({ data }: any) => {
        const row = { id: uid("cls"), ...data, createdAt: new Date() };
        mockStore.classifications.push(row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const idx = mockStore.classifications.findIndex((c) => c.id === where.id);
        mockStore.classifications[idx] = { ...mockStore.classifications[idx], ...data };
        return mockStore.classifications[idx];
      },
    },
    evidenceSpan: {
      create: async ({ data }: any) => {
        const row = { id: uid("sp"), ...data };
        mockStore.spans.push(row);
        return row;
      },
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
    humanReview: {
      create: async ({ data }: any) => {
        const row = { id: uid("rev"), ...data, reviewedAt: new Date() };
        mockStore.reviews.push(row);
        return row;
      },
    },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(db),
  };
  return { db, prisma: db };
});

import { ingestFeedbackBatch } from "@/services/ingestion";
import {
  classifySourceRecord,
  deterministicClassify,
  runClassificationBatch,
} from "@/services/classification";
import { submitHumanReview } from "@/services/research";
import { collectYouTubePublicComments } from "@/services/collectors/youtubeCollector";
import { collectRedditDiscussions } from "@/services/collectors/redditCollector";
import { runMultiMarketCollection } from "@/services/collectors/multiMarketCollector";
import * as classifyBatchRoute from "@/app/api/classify/batch/route";

describe("Phase 1 Collection, Multi-Market Deduplication & Batch Classification", () => {
  beforeEach(() => {
    mockStore.sources = [];
    mockStore.runs = [];
    mockStore.records = [];
    mockStore.occurrences = [];
    mockStore.classifications = [];
    mockStore.spans = [];
    mockStore.aiLogs = [];
    mockStore.reviews = [];
    seq = 1;
  });

  it("persists platformMetadataJson (country, language, rating) and deduplicates cross-market occurrences", async () => {
    const first = await ingestFeedbackBatch(
      [
        {
          sourceKey: "APP_STORE",
          rawText: "Technician arrived on time and cleaned the split AC coils properly.",
          country: "in",
          language: "en",
          rating: 5,
          platformMetadata: { storefront: "in", appId: "1032480595" },
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "appstore-in-1",
        },
      ],
      { sourceKey: "APP_STORE", provenanceTier: "VERIFIED_PUBLIC" }
    );

    const second = await ingestFeedbackBatch(
      [
        {
          sourceKey: "APP_STORE",
          rawText: "Technician arrived on time and cleaned the split AC coils properly.",
          country: "ae",
          language: "en",
          rating: 5,
          platformMetadata: { storefront: "ae", appId: "1032480595" },
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "appstore-ae-1",
        },
      ],
      { sourceKey: "APP_STORE", provenanceTier: "VERIFIED_PUBLIC" }
    );

    expect(first.insertedRecords).toBe(1);
    expect(second.insertedRecords).toBe(0);
    expect(second.duplicateOccurrencesLinked).toBe(1);
    expect(mockStore.records).toHaveLength(1);
    expect(mockStore.occurrences).toHaveLength(2);
    expect(mockStore.occurrences[0].platformMetadataJson.country).toBe("in");
    expect(mockStore.occurrences[1].platformMetadataJson.country).toBe("ae");
    expect(mockStore.occurrences[0].platformMetadataJson.rating).toBe(5);
  });

  it("skips YouTube and Reddit gracefully without fabricating records when credentials are absent", async () => {
    const prevYt = process.env.YOUTUBE_API_KEY;
    const prevRdId = process.env.REDDIT_CLIENT_ID;
    const prevRdSec = process.env.REDDIT_CLIENT_SECRET;
    delete process.env.YOUTUBE_API_KEY;
    delete process.env.REDDIT_CLIENT_ID;
    delete process.env.REDDIT_CLIENT_SECRET;

    const yt = await collectYouTubePublicComments({ videoIds: ["abc12345"] });
    const rd = await collectRedditDiscussions();
    const mmPreview = await runMultiMarketCollection({
      markets: ["in", "ae", "sg"],
      previewOnly: true,
    });

    expect(yt.status).toBe("SKIPPED_MISSING_API_KEY");
    expect(yt.rawFetched).toBe(0);
    expect(rd.status).toBe("SKIPPED_MISSING_CREDENTIALS");
    expect(rd.rawFetched).toBe(0);
    expect(mmPreview.mode).toBe("PREVIEW_ONLY");
    expect(mmPreview.plannedAdapters).toHaveLength(6);

    if (prevYt !== undefined) process.env.YOUTUBE_API_KEY = prevYt;
    if (prevRdId !== undefined) process.env.REDDIT_CLIENT_ID = prevRdId;
    if (prevRdSec !== undefined) process.env.REDDIT_CLIENT_SECRET = prevRdSec;
  });

  it("enforces classification batch idempotency and multi-label taxonomy validation", async () => {
    await ingestFeedbackBatch(
      [
        {
          sourceKey: "GOOGLE_PLAY",
          rawText:
            "AC technician arrived late and charged extra money for gas refill without clear bill.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "gp-1",
        },
      ],
      { sourceKey: "GOOGLE_PLAY", provenanceTier: "VERIFIED_PUBLIC" }
    );

    const batch1 = await runClassificationBatch({ batchSize: 10, dryRun: false });
    expect(batch1.processedCount).toBe(1);
    expect(mockStore.classifications).toHaveLength(1);

    // Re-running on same record is idempotent (skips already classified)
    const repeatRes = await classifySourceRecord(mockStore.records[0].id);
    expect(repeatRes.skippedIdempotent).toBe(true);
    expect(mockStore.classifications).toHaveLength(1);

    const det = deterministicClassify(
      "Great AC cleaning service, technician was polite and on time."
    );
    expect(det.aspectTags[0].serviceCategory).toBe("AC_APPLIANCE");
    expect(det.aspectTags[0].aspectSentiment).toBe("POSITIVE");
  });

  it("persists human review status transitions and blocks writes in READ_ONLY_PUBLIC_MODE", async () => {
    await ingestFeedbackBatch(
      [
        {
          sourceKey: "APP_STORE",
          rawText: "Bathroom cleaning was incomplete and support chatbot kept looping.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "as-1",
        },
      ],
      { sourceKey: "APP_STORE", provenanceTier: "VERIFIED_PUBLIC" }
    );
    const cls = await classifySourceRecord(mockStore.records[0].id);

    const rev = await submitHumanReview({
      classificationId: cls.classificationId,
      reviewerName: "Lead PM Researcher",
      decision: "APPROVED_AS_IS",
      notes: "Accurate span and friction tag.",
    });
    expect(rev.reviewOutcome).toBe("APPROVED_AS_IS");
    expect(mockStore.classifications[0].reviewStatus).toBe("APPROVED_AS_IS");

    const prevReadOnly = process.env.READ_ONLY_PUBLIC_MODE;
    process.env.READ_ONLY_PUBLIC_MODE = "true";
    const blockedRes = await classifyBatchRoute.POST(
      new NextRequest("http://localhost:3002/api/classify/batch", {
        method: "POST",
        body: JSON.stringify({ batchSize: 10, dryRun: true }),
      })
    );
    expect(blockedRes.status).toBe(403);
    if (prevReadOnly !== undefined) process.env.READ_ONLY_PUBLIC_MODE = prevReadOnly;
    else delete process.env.READ_ONLY_PUBLIC_MODE;
  });

  it("processes a multi-record batch with worker-pool concurrency, grouped span inserts, and latency metrics", async () => {
    await ingestFeedbackBatch(
      [
        {
          sourceKey: "GOOGLE_PLAY",
          rawText: "AC gas refill was quick and technician explained everything clearly.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "conc-1",
        },
        {
          sourceKey: "GOOGLE_PLAY",
          rawText: "Salon professional arrived 45 minutes late and rushed the cleanup.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "conc-2",
        },
        {
          sourceKey: "GOOGLE_PLAY",
          rawText: "Bathroom deep cleaning missed grout corners and had billing confusion.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "conc-3",
        },
        {
          sourceKey: "APP_STORE",
          rawText: "Water purifier filter replacement was seamless and transparent.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "conc-4",
        },
        {
          sourceKey: "APP_STORE",
          rawText: "Carpentry repair had hidden spare part charges added after work.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "conc-5",
        },
        {
          sourceKey: "APP_STORE",
          rawText: "Pest control gel treatment worked well with zero smell.",
          provenanceTier: "VERIFIED_PUBLIC",
          externalId: "conc-6",
        },
      ],
      { sourceKey: "GOOGLE_PLAY", provenanceTier: "VERIFIED_PUBLIC" }
    );

    const res = await runClassificationBatch({
      batchSize: 6,
      dryRun: false,
      concurrency: 3,
      maxRpm: 120,
    });

    expect(res.processedCount).toBe(6);
    expect(res.failedCount).toBe(0);
    expect(res.concurrency).toBe(3);
    expect(res.maxRpm).toBe(120);
    expect(res.totalDurationMs).toBeGreaterThanOrEqual(0);
    expect(res.recordsPerMinute).toBeGreaterThanOrEqual(0);
    expect(res.p95LatencyMs).toBeGreaterThanOrEqual(0);
    expect(res.totalDbWriteTimeMs).toBeGreaterThanOrEqual(0);
    expect(mockStore.classifications).toHaveLength(6);
    expect(new Set(mockStore.classifications.map((c) => c.sourceRecordId)).size).toBe(6);
    expect(mockStore.spans.length).toBeGreaterThan(0);
  });
});
