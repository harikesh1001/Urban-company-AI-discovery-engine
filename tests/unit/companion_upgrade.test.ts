import { describe, expect, it } from "vitest";
import {
  formatCategoryLabel,
  formatRecoveryTitle,
  parseRecoveryChecklistItem,
  RECOVERY_STAGES,
  resolveRecordProvenance,
} from "@/components/companion/types";

describe("Home Care Companion Upgrade — Recovery Lifecycle & Category Helpers", () => {
  it("formats and parses all 5 recovery lifecycle stages cleanly", () => {
    for (const st of RECOVERY_STAGES) {
      const formatted = formatRecoveryTitle(
        st.key,
        "Recurring Fault / Leak",
        "Water dripping near indoor unit."
      );
      const parsed = parseRecoveryChecklistItem({
        id: "chk-1",
        title: formatted,
        category: "AC_APPLIANCE",
        isCompleted: st.key === "RESOLVED",
        contentOrigin: "CUSTOMER_ENTERED",
      });
      expect(parsed.stage).toBe(st.key);
      expect(parsed.issueType).toBe("Recurring Fault / Leak");
      expect(parsed.summary).toBe("Water dripping near indoor unit.");
      expect(parsed.isCompleted).toBe(st.key === "RESOLVED");
    }
  });

  it("supports legacy [RECOVERY: REPORTED] checklist titles gracefully", () => {
    const parsed = parseRecoveryChecklistItem({
      id: "chk-legacy",
      title: "[RECOVERY: REPORTED] Split AC Service — Incomplete Work: missed drain flush",
      category: "AC_APPLIANCE",
      isCompleted: false,
      contentOrigin: "CUSTOMER_ENTERED",
    });
    expect(parsed.stage).toBe("ISSUE_REPORTED");
    expect(parsed.summary).toContain("Split AC Service");
  });

  it("formats service category labels consistently", () => {
    expect(formatCategoryLabel("AC_APPLIANCE")).toBe("AC & Appliances");
    expect(formatCategoryLabel("HOME_CLEANING")).toBe("Cleaning");
    expect(formatCategoryLabel("REPAIR_MAINTENANCE")).toBe("Repairs");
    expect(formatCategoryLabel("SALON_SPA")).toBe("Salon & Spa");
  });

  it("resolves DEMO_DATA, CUSTOMER_ENTERED, and AI_SUGGESTED provenance consistently without inferring from household names", () => {
    expect(
      resolveRecordProvenance({ isDemo: true, contentOrigin: "CUSTOMER_ENTERED" })
    ).toBe("DEMO_DATA");
    expect(
      resolveRecordProvenance({ isDemo: true, contentOrigin: "DEMO_DATA" })
    ).toBe("DEMO_DATA");
    expect(
      resolveRecordProvenance({ isDemo: false, contentOrigin: "CUSTOMER_ENTERED" })
    ).toBe("CUSTOMER_ENTERED");
    expect(
      resolveRecordProvenance({ isDemo: false, contentOrigin: "AI_SUGGESTED" })
    ).toBe("AI_SUGGESTED");
    expect(resolveRecordProvenance({ isDemo: false, contentOrigin: null })).toBe(
      "CUSTOMER_ENTERED"
    );
  });
});
