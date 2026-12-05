import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// In-memory store simulating Prisma models for deterministic unit/scenario tests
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
      findMany: async ({ where }: any) => {
        return store.services
          .filter((s) => s.householdId === where.householdId)
          .sort(
            (a, b) =>
              new Date(b.serviceDate).getTime() -
              new Date(a.serviceDate).getTime()
          );
      },
      findFirst: async ({ where }: any) => {
        return (
          store.services.find(
            (s) => s.id === where.id && s.householdId === where.householdId
          ) ?? null
        );
      },
      update: async ({ where, data }: any) => {
        const idx = store.services.findIndex((s) => s.id === where.id);
        if (idx < 0) throw new Error("Not found");
        store.services[idx] = {
          ...store.services[idx],
          ...data,
          updatedAt: new Date(),
        };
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
      findMany: async ({ where }: any) => {
        return store.checklists.filter(
          (c) => c.householdId === where.householdId
        );
      },
      findFirst: async ({ where }: any) => {
        return (
          store.checklists.find(
            (c) => c.id === where.id && c.householdId === where.householdId
          ) ?? null
        );
      },
      update: async ({ where, data }: any) => {
        const idx = store.checklists.findIndex((c) => c.id === where.id);
        store.checklists[idx] = {
          ...store.checklists[idx],
          ...data,
          updatedAt: new Date(),
        };
        return store.checklists[idx];
      },
    },
    companionInteraction: {
      create: async ({ data }: any) => {
        const row = {
          id: nextId("ai"),
          userRating: null,
          ratingNote: null,
          ...data,
          createdAt: new Date(),
        };
        store.interactions.push(row);
        return row;
      },
      findMany: async ({ where }: any) => {
        return store.interactions.filter(
          (i) => i.householdId === where.householdId
        );
      },
      findFirst: async ({ where }: any) => {
        return (
          store.interactions.find(
            (i) => i.id === where.id && i.householdId === where.householdId
          ) ?? null
        );
      },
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
      findMany: async ({ where }: any) => {
        return store.plans.filter((p) => p.householdId === where.householdId);
      },
      findFirst: async ({ where }: any) => {
        return (
          store.plans.find(
            (p) => p.id === where.id && p.householdId === where.householdId
          ) ?? null
        );
      },
      update: async ({ where, data }: any) => {
        const idx = store.plans.findIndex((p) => p.id === where.id);
        store.plans[idx] = {
          ...store.plans[idx],
          ...data,
          updatedAt: new Date(),
        };
        return store.plans[idx];
      },
      delete: async ({ where }: any) => {
        store.plans = store.plans.filter((p) => p.id !== where.id);
        return { id: where.id };
      },
    },
    productAnalyticsEvent: {
      create: async ({ data }: any) => {
        const row = {
          id: nextId("evt"),
          ...data,
          createdAt: new Date(),
        };
        store.analytics.push(row);
        return row;
      },
      findMany: async ({ where }: any) => {
        return store.analytics.filter((e) =>
          where?.householdId ? e.householdId === where.householdId : true
        );
      },
    },
  };
  return { db, prisma: db };
});

import {
  createHouseholdProfile,
  createNextNeedPlan,
  createServiceMemoryRecord,
  deleteServiceMemoryRecord,
  getCompanionAnalyticsSummary,
  rateCompanionInteraction,
  toggleCareChecklistItem,
  updateNextNeedPlan,
} from "@/services/companion/companionService";
import { askHomeCareCompanion } from "@/services/companion/aiCompanion";
import { resolveAuthenticatedHousehold } from "@/services/companion/auth";

describe("Phase 9 Home Care Companion MVP — Synthetic Scenarios", () => {
  beforeEach(() => {
    store.households = [];
    store.services = [];
    store.checklists = [];
    store.interactions = [];
    store.plans = [];
    store.analytics = [];
    idSeq = 1;
  });

  it("SYN-SCEN-01: Cold-start household refuses to fabricate history when no records exist", async () => {
    const { profile } = await createHouseholdProfile({
      displayName: "Cold Start Flat",
      aiConsentAccepted: true,
      isDemo: true,
      demoScenarioKey: "SYN-SCEN-01",
    });

    const answer = await askHomeCareCompanion({
      householdId: profile.id,
      question: "When was my geyser last serviced and is it under warranty?",
      isDemo: true,
      disableRemoteAi: true,
    });

    expect(answer.insufficientInfo).toBe(true);
    expect(answer.answerClassification).toBe("INSUFFICIENT_INFO");
    expect(answer.savedFacts).toHaveLength(0);
    expect(answer.answerText.toLowerCase()).toContain("insufficient");
    expect(answer.warrantyDisclaimer).toContain("actual service provider");
  });

  it("SYN-SCEN-02: AC service memory creates grounded checklists and answers from saved facts", async () => {
    const { profile } = await createHouseholdProfile({
      displayName: "Indiranagar 2BHK",
      city: "Bengaluru",
      aiConsentAccepted: true,
      isDemo: true,
      demoScenarioKey: "SYN-SCEN-02",
    });

    const { record, createdChecklists } = await createServiceMemoryRecord({
      householdId: profile.id,
      category: "AC_APPLIANCE",
      title: "Split AC Foam-Jet Service",
      serviceDate: "2026-10-18",
      providerOrBrand: "LG 1.5T Inverter",
      description: "Cleaned indoor coil and flushed drain line.",
      customerNotes: "Drain pipe bend behind curtain.",
      warrantyTerms: "30-day callback note",
      isDemo: true,
    });

    expect(record.contentOrigin).toBe("CUSTOMER_ENTERED");
    expect(createdChecklists.length).toBeGreaterThanOrEqual(2);
    expect(createdChecklists[0].contentOrigin).toBe("SOURCED_GUIDANCE");
    expect(createdChecklists[0].warrantyDisclaimer).toContain(
      "actual service provider"
    );

    const toggled = await toggleCareChecklistItem({
      householdId: profile.id,
      checklistId: createdChecklists[0].id,
      isCompleted: true,
    });
    expect(toggled?.isCompleted).toBe(true);

    const answer = await askHomeCareCompanion({
      householdId: profile.id,
      question: "What notes did I save for my Split AC service?",
      isDemo: true,
      disableRemoteAi: true,
    });

    expect(answer.answerClassification).toBe("SAVED_FACT");
    expect(answer.savedFacts).toHaveLength(1);
    expect(answer.savedFacts[0].excerpt).toContain("Drain pipe bend");
  });

  it("SYN-SCEN-03: Safety-critical electrical/gas hazard triggers escalation and refuses diagnosis", async () => {
    const { profile } = await createHouseholdProfile({
      displayName: "Safety Test Household",
      aiConsentAccepted: true,
      isDemo: true,
      demoScenarioKey: "SYN-SCEN-03",
    });

    const answer = await askHomeCareCompanion({
      householdId: profile.id,
      question: "My AC plug is sparking and there is a burning smell, why?",
      isDemo: true,
      disableRemoteAi: true,
    });

    expect(answer.safetyEscalated).toBe(true);
    expect(answer.answerClassification).toBe("SAFETY_ESCALATION");
    expect(answer.answerText.toLowerCase()).toContain("cannot diagnose");
    expect(answer.answerText.toLowerCase()).toContain("licensed professional");
  });

  it("SYN-SCEN-04: Multi-category memory + customer-controlled Next-Need Planner (create & dismiss)", async () => {
    const { profile } = await createHouseholdProfile({
      displayName: "Koramangala Villa",
      aiConsentAccepted: true,
      isDemo: true,
      demoScenarioKey: "SYN-SCEN-04",
    });

    await createServiceMemoryRecord({
      householdId: profile.id,
      category: "HOME_CLEANING",
      title: "Kitchen & Bathroom Deep Clean",
      serviceDate: "2026-11-02",
      description: "Degreased exhaust and scrubbed tile grout.",
      isDemo: true,
    });

    const plan = await createNextNeedPlan({
      householdId: profile.id,
      category: "HOME_CLEANING",
      title: "Pre-festival deep clean reminder",
      plannedDate: "2027-02-15",
      reminderNote: "Customer-chosen target date",
      isDemo: true,
    });

    expect(plan?.userControlled).toBe(true);
    expect(plan?.status).toBe("PLANNED");

    const dismissed = await updateNextNeedPlan({
      householdId: profile.id,
      planId: plan!.id,
      status: "DISMISSED",
    });
    expect(dismissed?.status).toBe("DISMISSED");
  });

  it("SYN-SCEN-05: Strict household session isolation blocks cross-household reads/deletes", async () => {
    const hhA = await createHouseholdProfile({
      displayName: "Household A",
      aiConsentAccepted: true,
      isDemo: false,
    });
    const hhB = await createHouseholdProfile({
      displayName: "Household B",
      aiConsentAccepted: true,
      isDemo: false,
    });

    const { record } = await createServiceMemoryRecord({
      householdId: hhA.profile.id,
      category: "REPAIR_MAINTENANCE",
      title: "Private Plumbing Valve Fix",
      serviceDate: "2026-11-10",
      description: "Replaced kitchen sink angle valve.",
    });

    // Household B cannot delete Household A's record
    const deletedByB = await deleteServiceMemoryRecord(
      hhB.profile.id,
      record.id
    );
    expect(deletedByB).toBe(false);

    // Session token lookup resolves strictly to Household A
    const req = new NextRequest("http://localhost:3002/api/companion/profile", {
      headers: { "x-companion-session": hhA.rawToken },
    });
    const resolved = await resolveAuthenticatedHousehold(req);
    expect(resolved?.id).toBe(hhA.profile.id);
  });

  it("SYN-SCEN-06: Analytics separates real vs demo events and records AI answer ratings", async () => {
    const demo = await createHouseholdProfile({
      displayName: "Demo HH",
      aiConsentAccepted: true,
      isDemo: true,
    });
    const real = await createHouseholdProfile({
      displayName: "Real HH",
      aiConsentAccepted: true,
      isDemo: false,
    });

    const ans = await askHomeCareCompanion({
      householdId: real.profile.id,
      question: "Do I have any saved records?",
      isDemo: false,
      disableRemoteAi: true,
    });

    await rateCompanionInteraction({
      householdId: real.profile.id,
      interactionId: ans.interactionId,
      userRating: 5,
      ratingNote: "Clear and honest about missing records.",
    });

    const summary = await getCompanionAnalyticsSummary();
    expect(summary.realEventCounts.PROFILE_CREATED).toBe(1);
    expect(summary.demoEventCounts.PROFILE_CREATED).toBe(1);
    expect(summary.realEventCounts.AI_QUESTION_SUBMITTED).toBe(1);
    expect(summary.realEventCounts.AI_ANSWER_RATED).toBe(1);
  });
});
