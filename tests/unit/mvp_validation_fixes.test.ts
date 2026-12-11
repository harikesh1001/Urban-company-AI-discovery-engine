import { beforeEach, describe, expect, it, vi } from "vitest";

const mockFindManyServices = vi.fn();
const mockFindManyChecklists = vi.fn();
const mockFindManyPlans = vi.fn();
const mockCreateInteraction = vi.fn();
const mockCreateAnalytics = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    serviceMemoryRecord: {
      findMany: (...args: any[]) => mockFindManyServices(...args),
    },
    careChecklistItem: {
      findMany: (...args: any[]) => mockFindManyChecklists(...args),
    },
    nextNeedPlan: {
      findMany: (...args: any[]) => mockFindManyPlans(...args),
    },
    companionInteraction: {
      create: (...args: any[]) => mockCreateInteraction(...args),
    },
    productAnalyticsEvent: {
      create: (...args: any[]) => mockCreateAnalytics(...args),
    },
  },
}));

import { askHomeCareCompanion } from "@/services/companion/aiCompanion";
import {
  formatWarrantyStatusLabel,
  parseRecoveryChecklistItem,
} from "@/components/companion/types";
import {
  blockIfReadOnlyPublicMode,
  isReadOnlyPublicMode,
} from "@/lib/api-guard";

describe("MVP Validation Regression Fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateInteraction.mockImplementation(async ({ data }: any) => ({
      id: "int-1",
      ...data,
    }));
    mockCreateAnalytics.mockResolvedValue({ id: "evt-1" });
    mockFindManyServices.mockResolvedValue([
      {
        id: "srv-ac-1",
        title: "Split AC Foam-Jet Service",
        category: "AC_APPLIANCE",
        serviceDate: new Date("2026-10-18T00:00:00Z"),
        providerOrBrand: "Daikin Split AC",
        description: "Coil foam wash, drain line flush, airflow check",
        customerNotes: "Cool air restored",
        warrantyTerms: "30-day service callback note",
        warrantyExpiresAt: new Date("2026-11-17T00:00:00Z"),
        isDemo: true,
        contentOrigin: "DEMO_DATA",
      },
    ]);
    mockFindManyChecklists.mockResolvedValue([
      {
        id: "chk-issue-1",
        serviceRecordId: "srv-ac-1",
        category: "AC_APPLIANCE",
        title:
          "[RECOVERY | AWAITING_ACTION | Recurring Fault / Leak] Split AC Foam-Jet Service: Mild water drip near drain bend",
        isCompleted: false,
      },
    ]);
    mockFindManyPlans.mockResolvedValue([
      {
        id: "plan-1",
        category: "AC_APPLIANCE",
        title: "Pre-summer AC filter wash",
        plannedDate: new Date("2027-03-15T00:00:00Z"),
        reminderNote: "Check outdoor drain pipe",
        status: "PLANNED",
      },
    ]);
  });

  it("grounds AI Companion answers in live unresolved Recovery Tracker issues", async () => {
    const res = await askHomeCareCompanion({
      householdId: "hh-1",
      question: "Show me my unresolved service issues.",
      isDemo: true,
      disableRemoteAi: true,
    });
    expect(res.insufficientInfo).toBe(false);
    expect(res.answerClassification).toBe("SAVED_FACT");
    expect(res.answerText).toContain("Mild water drip near drain bend");
    expect(res.answerText).toContain("3. Awaiting action");
    expect(res.savedFacts.length).toBeGreaterThan(0);
  });

  it("grounds AI Companion answers in live upcoming maintenance reminders", async () => {
    const res = await askHomeCareCompanion({
      householdId: "hh-1",
      question: "Which appliances have upcoming maintenance reminders?",
      isDemo: true,
      disableRemoteAi: true,
    });
    expect(res.insufficientInfo).toBe(false);
    expect(res.answerClassification).toBe("SAVED_FACT");
    expect(res.answerText).toContain("Pre-summer AC filter wash");
    expect(res.answerText).toContain("2027-03-15");
  });

  it("still abstains honestly when asked about an unrecorded appliance", async () => {
    const res = await askHomeCareCompanion({
      householdId: "hh-1",
      question: "When was my washing machine repaired?",
      isDemo: true,
      disableRemoteAi: true,
    });
    expect(res.insufficientInfo).toBe(true);
    expect(res.answerClassification).toBe("INSUFFICIENT_INFO");
  });

  it("does not leak internal RecordID CUIDs into Gemini context prompts", async () => {
    let capturedPrompt = "";
    await askHomeCareCompanion({
      householdId: "hh-1",
      question: "When was my AC last serviced?",
      isDemo: true,
      aiClientOverride: {
        generateContent: async ({ contents }: any) => {
          capturedPrompt = String(contents);
          return {
            text: JSON.stringify({
              answerText: "Your Split AC was serviced on 2026-10-18.",
              insufficientInfo: false,
              aiSuggestions: [],
            }),
          };
        },
      },
    });
    expect(capturedPrompt).not.toContain("RecordID=");
    expect(capturedPrompt).not.toContain("srv-ac-1");
  });

  it("formats expired vs active warranty dates accurately", () => {
    const expired = formatWarrantyStatusLabel("2026-11-17T00:00:00Z", "2026-12-08");
    expect(expired).toEqual({
      label: "Warranty expired 2026-11-17",
      isExpired: true,
    });

    const active = formatWarrantyStatusLabel("2027-03-01T00:00:00Z", "2026-12-08");
    expect(active).toEqual({
      label: "Warranty until 2027-03-01",
      isExpired: false,
    });

    expect(formatWarrantyStatusLabel(null, "2026-12-08")).toBeNull();
  });

  it("parses recovery issue stage and summary accurately", () => {
    const parsed = parseRecoveryChecklistItem({
      id: "chk-1",
      title:
        "[RECOVERY | AWAITING_ACTION | Recurring Fault / Leak] Mild water drip near drain bend",
      isCompleted: false,
      category: "AC_APPLIANCE",
    });
    expect(parsed.stage).toBe("AWAITING_ACTION");
    expect(parsed.issueType).toBe("Recurring Fault / Leak");
    expect(parsed.summary).toBe("Mild water drip near drain bend");
    expect(parsed.isCompleted).toBe(false);
  });

  it("defaults to fail-safe read-only public mode on Vercel/production when env var is unset", () => {
    const prevMode = process.env.READ_ONLY_PUBLIC_MODE;
    const prevVercel = process.env.VERCEL;
    delete process.env.READ_ONLY_PUBLIC_MODE;
    process.env.VERCEL = "1";

    expect(isReadOnlyPublicMode()).toBe(true);
    expect(blockIfReadOnlyPublicMode()?.status).toBe(403);

    if (prevMode !== undefined) process.env.READ_ONLY_PUBLIC_MODE = prevMode;
    else delete process.env.READ_ONLY_PUBLIC_MODE;
    if (prevVercel !== undefined) process.env.VERCEL = prevVercel;
    else delete process.env.VERCEL;
  });
});
