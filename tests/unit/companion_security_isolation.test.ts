import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const store = {
  households: [] as any[],
  services: [] as any[],
  checklists: [] as any[],
  interactions: [] as any[],
  plans: [] as any[],
  analytics: [] as any[],
};

let idSeq = 1;
const nextId = (prefix: string) => `${prefix}_${idSeq++}`;

vi.mock("@/lib/db", () => {
  const db = {
    householdProfile: {
      create: async ({ data }: any) => {
        const row = {
          id: nextId("hh"),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.households.push(row);
        return row;
      },
      findUnique: async ({ where }: any) => {
        if (where.sessionTokenHash) {
          return (
            store.households.find(
              (h) => h.sessionTokenHash === where.sessionTokenHash
            ) ?? null
          );
        }
        if (where.id) {
          return store.households.find((h) => h.id === where.id) ?? null;
        }
        return null;
      },
      update: async ({ where, data }: any) => {
        const idx = store.households.findIndex((h) => h.id === where.id);
        store.households[idx] = { ...store.households[idx], ...data };
        return store.households[idx];
      },
    },
    serviceMemoryRecord: {
      create: async ({ data }: any) => {
        const row = {
          id: nextId("svc"),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.services.push(row);
        return row;
      },
      findMany: async ({ where }: any) =>
        store.services.filter((s) => s.householdId === where.householdId),
      findFirst: async ({ where }: any) =>
        store.services.find(
          (s) => s.id === where.id && s.householdId === where.householdId
        ) ?? null,
      update: async ({ where, data }: any) => {
        const idx = store.services.findIndex((s) => s.id === where.id);
        store.services[idx] = { ...store.services[idx], ...data };
        return store.services[idx];
      },
      delete: async ({ where }: any) => {
        store.services = store.services.filter((s) => s.id !== where.id);
        return { id: where.id };
      },
    },
    careChecklistItem: {
      create: async ({ data }: any) => {
        const row = {
          id: nextId("chk"),
          isCompleted: false,
          completedAt: null,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.checklists.push(row);
        return row;
      },
      findMany: async ({ where }: any) =>
        store.checklists.filter((c) => c.householdId === where.householdId),
      findFirst: async ({ where }: any) =>
        store.checklists.find(
          (c) => c.id === where.id && c.householdId === where.householdId
        ) ?? null,
      update: async ({ where, data }: any) => {
        const idx = store.checklists.findIndex((c) => c.id === where.id);
        store.checklists[idx] = { ...store.checklists[idx], ...data };
        return store.checklists[idx];
      },
      deleteMany: async ({ where }: any) => {
        const before = store.checklists.length;
        store.checklists = store.checklists.filter((c) => {
          const matchHousehold = !where.householdId || c.householdId === where.householdId;
          const matchService = !where.serviceRecordId || c.serviceRecordId === where.serviceRecordId;
          const matchNotOrigin =
            !where.contentOrigin?.not || c.contentOrigin !== where.contentOrigin.not;
          return !(matchHousehold && matchService && matchNotOrigin);
        });
        return { count: before - store.checklists.length };
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        store.checklists = store.checklists.map((c) => {
          const matchHousehold = !where.householdId || c.householdId === where.householdId;
          const matchService = !where.serviceRecordId || c.serviceRecordId === where.serviceRecordId;
          const matchOrigin = !where.contentOrigin || c.contentOrigin === where.contentOrigin;
          if (matchHousehold && matchService && matchOrigin) {
            count += 1;
            return { ...c, ...data };
          }
          return c;
        });
        return { count };
      },
    },
    companionInteraction: {
      create: async ({ data }: any) => {
        const row = { id: nextId("ai"), ...data, createdAt: new Date() };
        store.interactions.push(row);
        return row;
      },
      findMany: async ({ where }: any) =>
        store.interactions.filter((i) => i.householdId === where.householdId),
      findFirst: async ({ where }: any) =>
        store.interactions.find(
          (i) => i.id === where.id && i.householdId === where.householdId
        ) ?? null,
      update: async ({ where, data }: any) => {
        const idx = store.interactions.findIndex((i) => i.id === where.id);
        store.interactions[idx] = { ...store.interactions[idx], ...data };
        return store.interactions[idx];
      },
    },
    nextNeedPlan: {
      create: async ({ data }: any) => {
        const row = {
          id: nextId("pln"),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        store.plans.push(row);
        return row;
      },
      findMany: async ({ where }: any) =>
        store.plans.filter((p) => p.householdId === where.householdId),
      findFirst: async ({ where }: any) =>
        store.plans.find(
          (p) => p.id === where.id && p.householdId === where.householdId
        ) ?? null,
      update: async ({ where, data }: any) => {
        const idx = store.plans.findIndex((p) => p.id === where.id);
        store.plans[idx] = { ...store.plans[idx], ...data };
        return store.plans[idx];
      },
      delete: async ({ where }: any) => {
        store.plans = store.plans.filter((p) => p.id !== where.id);
        return { id: where.id };
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        store.plans = store.plans.map((p) => {
          const matchHousehold = !where.householdId || p.householdId === where.householdId;
          const matchService = !where.serviceRecordId || p.serviceRecordId === where.serviceRecordId;
          if (matchHousehold && matchService) {
            count += 1;
            return { ...p, ...data };
          }
          return p;
        });
        return { count };
      },
    },
    productAnalyticsEvent: {
      create: async ({ data }: any) => {
        const row = { id: nextId("evt"), ...data, createdAt: new Date() };
        store.analytics.push(row);
        return row;
      },
      findMany: async ({ where }: any) =>
        store.analytics.filter((e) =>
          where?.householdId ? e.householdId === where.householdId : true
        ),
    },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(db),
  };
  return { db, prisma: db };
});

import {
  createHouseholdProfile,
  createNextNeedPlan,
  createServiceMemoryRecord,
  getCompanionAnalyticsSummary,
  logProductAnalyticsEvent,
} from "@/services/companion/companionService";
import { resetRateLimiterForTests } from "@/services/companion/security";
import * as servicesRoute from "@/app/api/companion/services/route";
import * as plannerRoute from "@/app/api/companion/planner/route";
import * as checklistsRoute from "@/app/api/companion/checklists/route";
import * as askRoute from "@/app/api/companion/ask/route";
import * as profileRoute from "@/app/api/companion/profile/route";

function makeReq(
  url: string,
  method: string,
  options?: {
    token?: string;
    body?: string | object;
    headers?: Record<string, string>;
  }
) {
  const headers: Record<string, string> = {
    host: "localhost:3002",
    ...(options?.headers ?? {}),
  };
  if (options?.token) {
    headers["x-companion-session"] = options.token;
  }
  const rawBody =
    typeof options?.body === "string"
      ? options.body
      : options?.body !== undefined
        ? JSON.stringify(options.body)
        : undefined;

  return new NextRequest(url, {
    method,
    headers,
    body: rawBody,
  });
}

describe("Phase 10 Security & Household Isolation Audit", () => {
  beforeEach(() => {
    store.households = [];
    store.services = [];
    store.checklists = [];
    store.interactions = [];
    store.plans = [];
    store.analytics = [];
    idSeq = 1;
    resetRateLimiterForTests();
  });

  it("blocks unauthenticated requests across all protected endpoints", async () => {
    const r1 = await servicesRoute.GET(
      makeReq("http://localhost:3002/api/companion/services", "GET")
    );
    const r2 = await plannerRoute.POST(
      makeReq("http://localhost:3002/api/companion/planner", "POST", {
        body: { category: "AC_APPLIANCE", title: "x", plannedDate: "2027-01-01" },
      })
    );
    const r3 = await askRoute.POST(
      makeReq("http://localhost:3002/api/companion/ask", "POST", {
        body: { question: "Hello?" },
      })
    );
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
  });

  it("blocks Household A from reading, modifying, or deleting Household B records (IDOR)", async () => {
    const hhA = await createHouseholdProfile({
      displayName: "Household A",
      aiConsentAccepted: true,
    });
    const hhB = await createHouseholdProfile({
      displayName: "Household B",
      aiConsentAccepted: true,
    });

    const { record: svcB, createdChecklists } = await createServiceMemoryRecord({
      householdId: hhB.profile.id,
      category: "AC_APPLIANCE",
      title: "Private B AC",
      serviceDate: "2026-11-01",
      description: "Private B description",
    });
    const planB = await createNextNeedPlan({
      householdId: hhB.profile.id,
      category: "AC_APPLIANCE",
      title: "Private B Plan",
      plannedDate: "2027-03-01",
    });

    // Read by A sees 0 records
    const getA = await servicesRoute.GET(
      makeReq("http://localhost:3002/api/companion/services", "GET", {
        token: hhA.rawToken,
      })
    );
    const getABody = await getA.json();
    expect(getABody.serviceRecords).toHaveLength(0);

    // Modify by A -> 404
    const patchSvc = await servicesRoute.PATCH(
      makeReq("http://localhost:3002/api/companion/services", "PATCH", {
        token: hhA.rawToken,
        body: { id: svcB.id, title: "Tampered" },
      })
    );
    const patchChk = await checklistsRoute.PATCH(
      makeReq("http://localhost:3002/api/companion/checklists", "PATCH", {
        token: hhA.rawToken,
        body: { id: createdChecklists[0].id, isCompleted: true },
      })
    );
    const patchPlan = await plannerRoute.PATCH(
      makeReq("http://localhost:3002/api/companion/planner", "PATCH", {
        token: hhA.rawToken,
        body: { id: planB!.id, status: "DISMISSED" },
      })
    );
    expect(patchSvc.status).toBe(404);
    expect(patchChk.status).toBe(404);
    expect(patchPlan.status).toBe(404);

    // Delete by A -> 404
    const delSvc = await servicesRoute.DELETE(
      makeReq(
        `http://localhost:3002/api/companion/services?id=${svcB.id}`,
        "DELETE",
        { token: hhA.rawToken }
      )
    );
    const delPlan = await plannerRoute.DELETE(
      makeReq(
        `http://localhost:3002/api/companion/planner?id=${planB!.id}`,
        "DELETE",
        { token: hhA.rawToken }
      )
    );
    expect(delSvc.status).toBe(404);
    expect(delPlan.status).toBe(404);
  });

  it("blocks demo session from accessing private household records", async () => {
    const privateHH = await createHouseholdProfile({
      displayName: "Private Real Household",
      aiConsentAccepted: true,
      isDemo: false,
    });
    const demoHH = await createHouseholdProfile({
      displayName: "Demo Household",
      aiConsentAccepted: true,
      isDemo: true,
    });

    const { record } = await createServiceMemoryRecord({
      householdId: privateHH.profile.id,
      category: "HOME_CLEANING",
      title: "Private Cleaning",
      serviceDate: "2026-11-12",
      description: "Private notes",
      isDemo: false,
    });

    const demoRead = await servicesRoute.GET(
      makeReq("http://localhost:3002/api/companion/services", "GET", {
        token: demoHH.rawToken,
      })
    );
    const demoBody = await demoRead.json();
    expect(demoBody.serviceRecords).toHaveLength(0);

    const demoDel = await servicesRoute.DELETE(
      makeReq(
        `http://localhost:3002/api/companion/services?id=${record.id}`,
        "DELETE",
        { token: demoHH.rawToken }
      )
    );
    expect(demoDel.status).toBe(404);
  });

  it("rejects invalid, expired, and server-revoked sessions", async () => {
    const hh = await createHouseholdProfile({
      displayName: "Session Lifecycle HH",
      aiConsentAccepted: true,
    });

    // Invalid token
    const badRes = await servicesRoute.GET(
      makeReq("http://localhost:3002/api/companion/services", "GET", {
        token: "f".repeat(64),
      })
    );
    expect(badRes.status).toBe(401);

    // Revoke via DELETE /api/companion/profile
    const revokeRes = await profileRoute.DELETE(
      makeReq("http://localhost:3002/api/companion/profile", "DELETE", {
        token: hh.rawToken,
      })
    );
    expect(revokeRes.status).toBe(200);

    // Reusing revoked token must fail with 401
    const afterRevoke = await servicesRoute.GET(
      makeReq("http://localhost:3002/api/companion/services", "GET", {
        token: hh.rawToken,
      })
    );
    expect(afterRevoke.status).toBe(401);

    // Expired session
    const hhExpired = await createHouseholdProfile({
      displayName: "Expired HH",
      aiConsentAccepted: true,
    });
    store.households.find((h) => h.id === hhExpired.profile.id).sessionExpiresAt =
      new Date(Date.now() - 10_000);

    const afterExpiry = await servicesRoute.GET(
      makeReq("http://localhost:3002/api/companion/services", "GET", {
        token: hhExpired.rawToken,
      })
    );
    expect(afterExpiry.status).toBe(401);
  });

  it("enforces CSRF origin check, payload limits, safe URLs, and AI rate limiting", async () => {
    const hh = await createHouseholdProfile({
      displayName: "Security Controls HH",
      aiConsentAccepted: true,
    });

    // Cross-origin CSRF mutation -> 403
    const csrfRes = await servicesRoute.POST(
      makeReq("http://localhost:3002/api/companion/services", "POST", {
        token: hh.rawToken,
        headers: { origin: "https://evil.example.com" },
        body: {
          category: "AC_APPLIANCE",
          title: "AC",
          serviceDate: "2026-11-01",
          description: "Test",
        },
      })
    );
    expect(csrfRes.status).toBe(403);

    // Malformed JSON -> 400
    const badJsonRes = await servicesRoute.POST(
      makeReq("http://localhost:3002/api/companion/services", "POST", {
        token: hh.rawToken,
        body: "{bad-json",
      })
    );
    expect(badJsonRes.status).toBe(400);

    // Oversized JSON (> 32 KB) -> 413
    const hugeRes = await servicesRoute.POST(
      makeReq("http://localhost:3002/api/companion/services", "POST", {
        token: hh.rawToken,
        body: {
          category: "AC_APPLIANCE",
          title: "AC",
          serviceDate: "2026-11-01",
          description: "x".repeat(40_000),
        },
      })
    );
    expect(hugeRes.status).toBe(413);

    // Unsafe javascript: URL -> 400
    const xssUrlRes = await servicesRoute.POST(
      makeReq("http://localhost:3002/api/companion/services", "POST", {
        token: hh.rawToken,
        body: {
          category: "AC_APPLIANCE",
          title: "AC",
          serviceDate: "2026-11-01",
          description: "Valid description",
          referenceUrl: "javascript:alert(1)",
        },
      })
    );
    expect(xssUrlRes.status).toBe(400);

    // Rate limit on /api/companion/ask (10/min allowed, 11th -> 429)
    for (let i = 0; i < 10; i++) {
      const ok = await askRoute.POST(
        makeReq("http://localhost:3002/api/companion/ask", "POST", {
          token: hh.rawToken,
          body: { question: "Do I have saved records?" },
        })
      );
      expect(ok.status).toBe(201);
    }
    const rateLimited = await askRoute.POST(
      makeReq("http://localhost:3002/api/companion/ask", "POST", {
        token: hh.rawToken,
        body: { question: "One too many" },
      })
    );
    expect(rateLimited.status).toBe(429);
  });

  it("strictly separates REAL_USER, DEMO, and SYNTHETIC_TEST analytics events", async () => {
    await logProductAnalyticsEvent({
      eventName: "SERVICE_ADDED",
      isDemo: false,
      eventOrigin: "REAL_USER",
    });
    await logProductAnalyticsEvent({
      eventName: "SERVICE_ADDED",
      isDemo: true,
      eventOrigin: "DEMO",
    });
    await logProductAnalyticsEvent({
      eventName: "SERVICE_ADDED",
      isDemo: true,
      eventOrigin: "SYNTHETIC_TEST",
    });

    const summary = await getCompanionAnalyticsSummary();
    expect(summary.realEventCounts.SERVICE_ADDED).toBe(1);
    expect(summary.demoEventCounts.SERVICE_ADDED).toBe(1);
    expect(summary.syntheticTestEventCounts.SERVICE_ADDED).toBe(1);
    expect(summary.note).toContain("do NOT represent Urban Company repeat bookings");
  });

  it("blocks Household A from reading or rating Household B AI interaction history", async () => {
    const hhA = await createHouseholdProfile({
      displayName: "Household A",
      aiConsentAccepted: true,
    });
    const hhB = await createHouseholdProfile({
      displayName: "Household B",
      aiConsentAccepted: true,
    });

    const askB = await askRoute.POST(
      makeReq("http://localhost:3002/api/companion/ask", "POST", {
        token: hhB.rawToken,
        body: { question: "Do I have any saved AC records?" },
      })
    );
    expect(askB.status).toBe(201);
    const askBBody = await askB.json();

    // Household A's GET /api/companion/ask must not include Household B's interaction
    const getA = await askRoute.GET(
      makeReq("http://localhost:3002/api/companion/ask", "GET", {
        token: hhA.rawToken,
      })
    );
    const getABody = await getA.json();
    expect(getABody.interactions).toHaveLength(0);

    // Household A cannot rate Household B's interaction -> 404
    const rateByA = await askRoute.PATCH(
      makeReq("http://localhost:3002/api/companion/ask", "PATCH", {
        token: hhA.rawToken,
        body: { interactionId: askBBody.interactionId, userRating: 1 },
      })
    );
    expect(rateByA.status).toBe(404);
  });

  it("deletes auto-generated checklists on service deletion while preserving customer-entered notes and unrelated checklists", async () => {
    const hh = await createHouseholdProfile({
      displayName: "Checklist Lifecycle HH",
      aiConsentAccepted: true,
    });

    // Record 1 (to be deleted) + Record 2 (unrelated, to be preserved)
    const { record: rec1, createdChecklists: rec1Auto } =
      await createServiceMemoryRecord({
        householdId: hh.profile.id,
        category: "AC_APPLIANCE",
        title: "Bedroom AC",
        serviceDate: "2026-11-01",
        description: "Coil wash",
      });
    const { createdChecklists: rec2Auto } = await createServiceMemoryRecord({
      householdId: hh.profile.id,
      category: "HOME_CLEANING",
      title: "Kitchen Deep Clean",
      serviceDate: "2026-11-05",
      description: "Chimney & tiles",
    });

    // Add a customer-entered note linked to rec1
    const customNoteRes = await checklistsRoute.POST(
      makeReq("http://localhost:3002/api/companion/checklists", "POST", {
        token: hh.rawToken,
        body: {
          serviceRecordId: rec1.id,
          category: "AC_APPLIANCE",
          title: "Technician told us not to block drain pipe",
          guidanceText: "Keep curtain clear of drain line.",
        },
      })
    );
    expect(customNoteRes.status).toBe(201);

    // Delete rec1
    const delRes = await servicesRoute.DELETE(
      makeReq(
        `http://localhost:3002/api/companion/services?id=${rec1.id}`,
        "DELETE",
        { token: hh.rawToken }
      )
    );
    expect(delRes.status).toBe(200);

    // Inspect remaining checklists
    const chkGet = await checklistsRoute.GET(
      makeReq("http://localhost:3002/api/companion/checklists", "GET", {
        token: hh.rawToken,
      })
    );
    const { checklistItems } = await chkGet.json();

    // Auto-generated items from rec1 are gone
    for (const autoItem of rec1Auto) {
      expect(
        checklistItems.some((c: any) => c.id === autoItem.id)
      ).toBe(false);
    }
    // Unrelated rec2 auto-generated checklists remain intact
    for (const unrelated of rec2Auto) {
      expect(
        checklistItems.some((c: any) => c.id === unrelated.id)
      ).toBe(true);
    }
    // Customer-entered instruction linked to rec1 is preserved & detached
    const preservedNote = checklistItems.find(
      (c: any) => c.contentOrigin === "CUSTOMER_ENTERED"
    );
    expect(preservedNote).toBeDefined();
    expect(preservedNote.serviceRecordId).toBeNull();
  });
});
