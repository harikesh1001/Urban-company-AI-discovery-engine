import { db } from "@/lib/db";
import {
  computeSessionExpiryDate,
  generateSessionToken,
  hashSessionToken,
} from "./auth";
import {
  getGroundedChecklistsForCategory,
  STANDARD_WARRANTY_DISCLAIMER,
} from "./careChecklists";

export type AnalyticsEventOrigin = "REAL_USER" | "DEMO" | "SYNTHETIC_TEST";

export const VALID_COMPANION_CATEGORIES = [
  "AC_APPLIANCE",
  "HOME_CLEANING",
  "SALON_SPA",
  "REPAIR_MAINTENANCE",
  "MULTI_CATEGORY",
  "OTHER_OR_UNSPECIFIED",
] as const;

export type CompanionCategory = (typeof VALID_COMPANION_CATEGORIES)[number];

export async function createHouseholdProfile(input: {
  displayName: string;
  city?: string;
  homeSize?: string;
  householdType?: string;
  aiConsentAccepted: boolean;
  isDemo?: boolean;
  eventOrigin?: AnalyticsEventOrigin;
  demoScenarioKey?: string;
}) {
  const rawToken = generateSessionToken();
  const sessionTokenHash = hashSessionToken(rawToken);
  const resolvedOrigin: AnalyticsEventOrigin =
    input.eventOrigin ?? (input.isDemo ? "DEMO" : "REAL_USER");

  const profile = await db.householdProfile.create({
    data: {
      displayName: input.displayName.trim(),
      city: input.city?.trim() || null,
      homeSize: input.homeSize?.trim() || null,
      householdType: input.householdType?.trim() || null,
      aiConsentAccepted: input.aiConsentAccepted,
      sessionTokenHash,
      sessionExpiresAt: computeSessionExpiryDate(),
      revokedAt: null,
      isDemo: Boolean(input.isDemo),
      eventOrigin: resolvedOrigin,
      demoScenarioKey: input.demoScenarioKey?.trim() || null,
    },
  });

  await db.productAnalyticsEvent.create({
    data: {
      householdId: profile.id,
      eventName: "PROFILE_CREATED",
      metadataJson: {
        isDemo: Boolean(input.isDemo),
        eventOrigin: resolvedOrigin,
        aiConsentAccepted: input.aiConsentAccepted,
      },
      isDemo: Boolean(input.isDemo),
      eventOrigin: resolvedOrigin,
    },
  });

  return { profile, rawToken };
}

export async function getHouseholdDashboardData(
  householdId: string,
  options?: { recordReturnVisit?: boolean }
) {
  const profile = await db.householdProfile.findUnique({
    where: { id: householdId },
    select: {
      id: true,
      displayName: true,
      city: true,
      homeSize: true,
      householdType: true,
      aiConsentAccepted: true,
      isDemo: true,
      demoScenarioKey: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!profile) return null;

  const [serviceRecords, checklistItems, nextNeeds, interactions] =
    await Promise.all([
      db.serviceMemoryRecord.findMany({
        where: { householdId },
        orderBy: { serviceDate: "desc" },
      }),
      db.careChecklistItem.findMany({
        where: { householdId },
        orderBy: [{ isCompleted: "asc" }, { createdAt: "desc" }],
      }),
      db.nextNeedPlan.findMany({
        where: { householdId },
        orderBy: [{ status: "asc" }, { plannedDate: "asc" }],
      }),
      db.companionInteraction.findMany({
        where: { householdId },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
    ]);

  if (options?.recordReturnVisit) {
    await db.productAnalyticsEvent.create({
      data: {
        householdId,
        eventName: "RETURN_VISIT",
        metadataJson: { recordCount: serviceRecords.length },
        isDemo: profile.isDemo,
      },
    });
  }

  return {
    profile,
    serviceRecords,
    checklistItems,
    nextNeeds,
    interactions,
  };
}

export async function createServiceMemoryRecord(input: {
  householdId: string;
  category: string;
  title: string;
  serviceDate: string;
  providerOrBrand?: string;
  description: string;
  customerNotes?: string;
  referenceUrl?: string;
  warrantyTerms?: string;
  warrantyExpiresAt?: string;
  isDemo?: boolean;
}) {
  const parsedDate = new Date(input.serviceDate);
  const parsedWarrantyDate = input.warrantyExpiresAt
    ? new Date(input.warrantyExpiresAt)
    : null;

  const record = await db.serviceMemoryRecord.create({
    data: {
      householdId: input.householdId,
      category: input.category,
      title: input.title.trim(),
      serviceDate: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
      providerOrBrand: input.providerOrBrand?.trim() || null,
      description: input.description.trim(),
      customerNotes: input.customerNotes?.trim() || null,
      referenceUrl: input.referenceUrl?.trim() || null,
      warrantyTerms: input.warrantyTerms?.trim() || null,
      warrantyExpiresAt:
        parsedWarrantyDate && !Number.isNaN(parsedWarrantyDate.getTime())
          ? parsedWarrantyDate
          : null,
      contentOrigin: input.isDemo ? "DEMO_DATA" : "CUSTOMER_ENTERED",
      isDemo: Boolean(input.isDemo),
    },
  });

  const templates = getGroundedChecklistsForCategory(input.category);
  const createdChecklists = await Promise.all(
    templates.map((tpl) =>
      db.careChecklistItem.create({
        data: {
          householdId: input.householdId,
          serviceRecordId: record.id,
          category: input.category,
          title: tpl.title,
          guidanceText: tpl.guidanceText,
          sourceCitation: tpl.sourceCitation,
          warrantyDisclaimer: tpl.warrantyDisclaimer,
          contentOrigin: input.isDemo ? "DEMO_DATA" : tpl.contentOrigin,
          isDemo: Boolean(input.isDemo),
        },
      })
    )
  );

  await db.productAnalyticsEvent.create({
    data: {
      householdId: input.householdId,
      eventName: "SERVICE_ADDED",
      metadataJson: {
        serviceRecordId: record.id,
        category: record.category,
        checklistCount: createdChecklists.length,
      },
      isDemo: Boolean(input.isDemo),
    },
  });

  return { record, createdChecklists };
}

export async function updateServiceMemoryRecord(input: {
  householdId: string;
  recordId: string;
  title?: string;
  category?: string;
  serviceDate?: string;
  providerOrBrand?: string;
  description?: string;
  customerNotes?: string;
  referenceUrl?: string;
  warrantyTerms?: string;
  warrantyExpiresAt?: string | null;
}) {
  const existing = await db.serviceMemoryRecord.findFirst({
    where: { id: input.recordId, householdId: input.householdId },
  });
  if (!existing) return null;

  const updated = await db.serviceMemoryRecord.update({
    where: { id: existing.id },
    data: {
      title: input.title !== undefined ? input.title.trim() : existing.title,
      category:
        input.category !== undefined ? input.category : existing.category,
      serviceDate:
        input.serviceDate !== undefined
          ? new Date(input.serviceDate)
          : existing.serviceDate,
      providerOrBrand:
        input.providerOrBrand !== undefined
          ? input.providerOrBrand.trim() || null
          : existing.providerOrBrand,
      description:
        input.description !== undefined
          ? input.description.trim()
          : existing.description,
      customerNotes:
        input.customerNotes !== undefined
          ? input.customerNotes.trim() || null
          : existing.customerNotes,
      referenceUrl:
        input.referenceUrl !== undefined
          ? input.referenceUrl.trim() || null
          : existing.referenceUrl,
      warrantyTerms:
        input.warrantyTerms !== undefined
          ? input.warrantyTerms.trim() || null
          : existing.warrantyTerms,
      warrantyExpiresAt:
        input.warrantyExpiresAt === null
          ? null
          : input.warrantyExpiresAt !== undefined
            ? new Date(input.warrantyExpiresAt)
            : existing.warrantyExpiresAt,
    },
  });

  await db.productAnalyticsEvent.create({
    data: {
      householdId: input.householdId,
      eventName: "SERVICE_REVISITED",
      metadataJson: { serviceRecordId: updated.id, action: "edited" },
      isDemo: existing.isDemo,
    },
  });

  return updated;
}

export async function deleteServiceMemoryRecord(
  householdId: string,
  recordId: string
): Promise<boolean> {
  const existing = await db.serviceMemoryRecord.findFirst({
    where: { id: recordId, householdId },
  });
  if (!existing) return false;

  await db.$transaction(async (tx) => {
    // Remove auto-generated checklists tied to this service record
    await tx.careChecklistItem.deleteMany({
      where: {
        householdId,
        serviceRecordId: existing.id,
        contentOrigin: { not: "CUSTOMER_ENTERED" },
      },
    });
    // Preserve independent customer-created care instructions by detaching
    await tx.careChecklistItem.updateMany({
      where: {
        householdId,
        serviceRecordId: existing.id,
        contentOrigin: "CUSTOMER_ENTERED",
      },
      data: { serviceRecordId: null },
    });
    // Preserve customer-controlled future plans by detaching
    await tx.nextNeedPlan.updateMany({
      where: {
        householdId,
        serviceRecordId: existing.id,
      },
      data: { serviceRecordId: null },
    });
    await tx.serviceMemoryRecord.delete({ where: { id: existing.id } });
  });

  return true;
}

export async function toggleCareChecklistItem(input: {
  householdId: string;
  checklistId: string;
  isCompleted: boolean;
}) {
  const existing = await db.careChecklistItem.findFirst({
    where: { id: input.checklistId, householdId: input.householdId },
  });
  if (!existing) return null;

  const updated = await db.careChecklistItem.update({
    where: { id: existing.id },
    data: {
      isCompleted: input.isCompleted,
      completedAt: input.isCompleted ? new Date() : null,
    },
  });

  await db.productAnalyticsEvent.create({
    data: {
      householdId: input.householdId,
      eventName: input.isCompleted ? "CHECKLIST_COMPLETED" : "CHECKLIST_OPENED",
      metadataJson: { checklistId: updated.id, category: updated.category },
      isDemo: existing.isDemo,
    },
  });

  return updated;
}

export async function createCustomChecklistItem(input: {
  householdId: string;
  serviceRecordId?: string;
  category: string;
  title: string;
  guidanceText: string;
  isDemo?: boolean;
}) {
  if (input.serviceRecordId) {
    const owned = await db.serviceMemoryRecord.findFirst({
      where: { id: input.serviceRecordId, householdId: input.householdId },
    });
    if (!owned) return null;
  }

  return db.careChecklistItem.create({
    data: {
      householdId: input.householdId,
      serviceRecordId: input.serviceRecordId || null,
      category: input.category,
      title: input.title.trim(),
      guidanceText: input.guidanceText.trim(),
      sourceCitation: "Customer-Entered Care Instruction",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "CUSTOMER_ENTERED",
      isDemo: Boolean(input.isDemo),
    },
  });
}

export async function createNextNeedPlan(input: {
  householdId: string;
  serviceRecordId?: string;
  category: string;
  title: string;
  plannedDate: string;
  reminderNote?: string;
  isDemo?: boolean;
}) {
  if (input.serviceRecordId) {
    const owned = await db.serviceMemoryRecord.findFirst({
      where: { id: input.serviceRecordId, householdId: input.householdId },
    });
    if (!owned) return null;
  }

  const parsedDate = new Date(input.plannedDate);
  const plan = await db.nextNeedPlan.create({
    data: {
      householdId: input.householdId,
      serviceRecordId: input.serviceRecordId || null,
      category: input.category,
      title: input.title.trim(),
      plannedDate: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
      reminderNote: input.reminderNote?.trim() || null,
      status: "PLANNED",
      userControlled: true,
      isDemo: Boolean(input.isDemo),
    },
  });

  await db.productAnalyticsEvent.create({
    data: {
      householdId: input.householdId,
      eventName: "FUTURE_NEED_CREATED",
      metadataJson: { planId: plan.id, category: plan.category },
      isDemo: Boolean(input.isDemo),
    },
  });

  return plan;
}

export async function updateNextNeedPlan(input: {
  householdId: string;
  planId: string;
  title?: string;
  plannedDate?: string;
  reminderNote?: string;
  status?: "PLANNED" | "COMPLETED" | "DISMISSED";
}) {
  const existing = await db.nextNeedPlan.findFirst({
    where: { id: input.planId, householdId: input.householdId },
  });
  if (!existing) return null;

  const updated = await db.nextNeedPlan.update({
    where: { id: existing.id },
    data: {
      title: input.title !== undefined ? input.title.trim() : existing.title,
      plannedDate:
        input.plannedDate !== undefined
          ? new Date(input.plannedDate)
          : existing.plannedDate,
      reminderNote:
        input.reminderNote !== undefined
          ? input.reminderNote.trim() || null
          : existing.reminderNote,
      status: input.status ?? existing.status,
    },
  });

  if (input.status === "DISMISSED") {
    await db.productAnalyticsEvent.create({
      data: {
        householdId: input.householdId,
        eventName: "FUTURE_NEED_DISMISSED",
        metadataJson: { planId: updated.id },
        isDemo: existing.isDemo,
      },
    });
  }

  return updated;
}

export async function deleteNextNeedPlan(
  householdId: string,
  planId: string
): Promise<boolean> {
  const existing = await db.nextNeedPlan.findFirst({
    where: { id: planId, householdId },
  });
  if (!existing) return false;

  await db.nextNeedPlan.delete({ where: { id: existing.id } });
  await db.productAnalyticsEvent.create({
    data: {
      householdId,
      eventName: "FUTURE_NEED_DISMISSED",
      metadataJson: { planId, action: "deleted" },
      isDemo: existing.isDemo,
    },
  });
  return true;
}

export async function rateCompanionInteraction(input: {
  householdId: string;
  interactionId: string;
  userRating: number;
  ratingNote?: string;
}) {
  const existing = await db.companionInteraction.findFirst({
    where: { id: input.interactionId, householdId: input.householdId },
  });
  if (!existing) return null;

  const updated = await db.companionInteraction.update({
    where: { id: existing.id },
    data: {
      userRating: Math.min(5, Math.max(1, Math.round(input.userRating))),
      ratingNote: input.ratingNote?.trim() || null,
    },
  });

  await db.productAnalyticsEvent.create({
    data: {
      householdId: input.householdId,
      eventName: "AI_ANSWER_RATED",
      metadataJson: {
        interactionId: updated.id,
        userRating: updated.userRating,
      },
      isDemo: existing.isDemo,
    },
  });

  return updated;
}

export async function logProductAnalyticsEvent(input: {
  householdId?: string;
  eventName: string;
  metadata?: Record<string, unknown>;
  isDemo?: boolean;
  eventOrigin?: AnalyticsEventOrigin;
}) {
  const resolvedOrigin: AnalyticsEventOrigin =
    input.eventOrigin ?? (input.isDemo ? "DEMO" : "REAL_USER");
  return db.productAnalyticsEvent.create({
    data: {
      householdId: input.householdId || null,
      eventName: input.eventName,
      metadataJson: (input.metadata ?? {}) as object,
      isDemo: Boolean(input.isDemo),
      eventOrigin: resolvedOrigin,
    },
  });
}

export async function getCompanionAnalyticsSummary(householdId?: string) {
  const where = householdId ? { householdId } : {};
  const events = await db.productAnalyticsEvent.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  const realCounts: Record<string, number> = {};
  const demoCounts: Record<string, number> = {};
  const syntheticTestCounts: Record<string, number> = {};

  for (const ev of events) {
    const origin = ev.eventOrigin || (ev.isDemo ? "DEMO" : "REAL_USER");
    const target =
      origin === "SYNTHETIC_TEST"
        ? syntheticTestCounts
        : origin === "DEMO" || ev.isDemo
          ? demoCounts
          : realCounts;
    target[ev.eventName] = (target[ev.eventName] ?? 0) + 1;
  }

  return {
    totalEvents: events.length,
    realEventCounts: realCounts,
    demoEventCounts: demoCounts,
    syntheticTestEventCounts: syntheticTestCounts,
    note: "Companion engagement events measure prototype product usage only and do NOT represent Urban Company repeat bookings.",
    recentEvents: events.slice(0, 20),
  };
}

export async function seedSyntheticDemoHousehold(
  scenarioKey = "SYNTHETIC_DEMO_HOUSEHOLD"
) {
  const { profile, rawToken } = await createHouseholdProfile({
    displayName: "Demo Household (Synthetic)",
    city: "Bengaluru",
    homeSize: "2 BHK Apartment",
    householdType: "Working Couple",
    aiConsentAccepted: true,
    isDemo: true,
    demoScenarioKey: scenarioKey,
  });

  const [ac] = await Promise.all([
    createServiceMemoryRecord({
      householdId: profile.id,
      category: "AC_APPLIANCE",
      title: "Split AC Foam-Jet Service (Master Bedroom)",
      serviceDate: "2026-10-18",
      providerOrBrand: "LG Dual Inverter 1.5T (Serviced via home care booking)",
      description:
        "Indoor coil foam-jet cleaning, drain line flush, and outdoor condenser wash.",
      customerNotes:
        "Technician noted drain pipe bend behind curtain should stay clear. Saved invoice in personal email.",
      warrantyTerms:
        "30-day service callback note entered by customer — verify against actual booking receipt.",
      warrantyExpiresAt: "2026-11-17",
      isDemo: true,
    }),
    createServiceMemoryRecord({
      householdId: profile.id,
      category: "HOME_CLEANING",
      title: "Bathroom & Kitchen Grout Deep Clean",
      serviceDate: "2026-11-05",
      providerOrBrand: "Household Deep Cleaning Visit",
      description:
        "Steam sanitization of kitchen tiles, exhaust degreasing, and bathroom hard-water scale removal.",
      customerNotes:
        "Avoid acidic cleaners on the matte black shower mixer.",
      isDemo: true,
    }),
    createServiceMemoryRecord({
      householdId: profile.id,
      category: "REPAIR_MAINTENANCE",
      title: "RO Water Purifier Filter & Membrane Check",
      serviceDate: "2026-09-22",
      providerOrBrand: "Aquaguard RO Unit",
      description: "Sediment and carbon pre-filter replaced; TDS measured at 58 ppm.",
      customerNotes: "Keep spare sediment cartridge box in utility cabinet.",
      isDemo: true,
    }),
  ]);

  await Promise.all([
    createNextNeedPlan({
      householdId: profile.id,
      serviceRecordId: ac.record.id,
      category: "AC_APPLIANCE",
      title: "Check AC filter mesh before summer peak (Customer-Chosen Date)",
      plannedDate: "2027-03-01",
      reminderNote: "User-set reminder only; not an automatic booking.",
      isDemo: true,
    }),
    // Seed 1 open recovery issue and 1 resolved recovery issue (DEMO_DATA)
    db.careChecklistItem.createMany({
      data: [
        {
          householdId: profile.id,
          serviceRecordId: ac.record.id,
          title:
            "[RECOVERY | AWAITING_ACTION | Recurring Fault / Leak] Split AC Foam-Jet Service: Mild water drip near drain bend",
          guidanceText:
            "Observed 48h after visit. Prototype household tracker only — not connected to live Urban Company support.",
          sourceCitation: "DEMO_DATA: Sample Post-Service Recovery Scenario",
          warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
          category: "AC_APPLIANCE",
          isCompleted: false,
          contentOrigin: "DEMO_DATA",
          isDemo: true,
        },
        {
          householdId: profile.id,
          serviceRecordId: ac.record.id,
          title:
            "[RECOVERY | RESOLVED | Conduct / Cleanup] Bathroom & Kitchen Grout Deep Clean: Exhaust fan cover re-aligned",
          guidanceText:
            "Follow-up completed and verified by household. Prototype demonstration record.",
          sourceCitation: "DEMO_DATA: Sample Resolved Recovery Scenario",
          warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
          category: "HOME_CLEANING",
          isCompleted: true,
          completedAt: new Date("2026-11-07T10:00:00Z"),
          contentOrigin: "DEMO_DATA",
          isDemo: true,
        },
      ],
    }),
  ]);

  return { profile, rawToken };
}
