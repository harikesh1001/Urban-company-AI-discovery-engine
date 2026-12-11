export type CompanionDestination = "home" | "my_home" | "ai_companion";

export type MyHomeSection = "services" | "care" | "issues";

export const SERVICE_CATEGORIES = [
  { value: "AC_APPLIANCE", label: "AC & Appliances" },
  { value: "HOME_CLEANING", label: "Cleaning" },
  { value: "REPAIR_MAINTENANCE", label: "Repairs" },
  { value: "SALON_SPA", label: "Salon & Spa" },
  { value: "MULTI_CATEGORY", label: "Multi-Service" },
  { value: "OTHER_OR_UNSPECIFIED", label: "Other Services" },
] as const;

export const RECOVERY_STAGES = [
  { key: "ISSUE_REPORTED", label: "1. Issue reported" },
  { key: "DETAILS_RECORDED", label: "2. Details recorded" },
  { key: "AWAITING_ACTION", label: "3. Awaiting action" },
  { key: "FOLLOW_UP_REQUIRED", label: "4. Follow-up required" },
  { key: "RESOLVED", label: "5. Resolved / closed" },
] as const;

export type RecoveryStageKey = (typeof RECOVERY_STAGES)[number]["key"];

export interface ParsedRecoveryItem {
  id: string;
  stage: RecoveryStageKey;
  issueType: string;
  summary: string;
  serviceRecordId?: string | null;
  category: string;
  isCompleted: boolean;
  contentOrigin: string;
  createdAt?: string;
}

export function parseRecoveryChecklistItem(item: any): ParsedRecoveryItem {
  const rawTitle = String(item?.title ?? "");
  const match = rawTitle.match(
    /^\[RECOVERY\s*\|\s*([A-Z_]+)\s*\|\s*([^\]]+)\]\s*(.*)$/
  );
  if (match) {
    const rawStage = match[1] as RecoveryStageKey;
    const validStage = RECOVERY_STAGES.some((s) => s.key === rawStage)
      ? rawStage
      : item?.isCompleted
        ? "RESOLVED"
        : "ISSUE_REPORTED";
    return {
      id: item.id,
      stage: item?.isCompleted ? "RESOLVED" : validStage,
      issueType: match[2].trim(),
      summary: match[3].trim(),
      serviceRecordId: item.serviceRecordId,
      category: item.category ?? "OTHER_OR_UNSPECIFIED",
      isCompleted: Boolean(item.isCompleted),
      contentOrigin: item.contentOrigin ?? "CUSTOMER_ENTERED",
      createdAt: item.createdAt,
    };
  }

  // Fallback for legacy "[RECOVERY: REPORTED] ..." format
  const legacyMatch = rawTitle.match(/^\[RECOVERY:\s*([A-Z_]+)\]\s*(.*)$/);
  if (legacyMatch) {
    return {
      id: item.id,
      stage: item?.isCompleted ? "RESOLVED" : "ISSUE_REPORTED",
      issueType: "Post-Service Issue",
      summary: legacyMatch[2].trim(),
      serviceRecordId: item.serviceRecordId,
      category: item.category ?? "OTHER_OR_UNSPECIFIED",
      isCompleted: Boolean(item.isCompleted),
      contentOrigin: item.contentOrigin ?? "CUSTOMER_ENTERED",
      createdAt: item.createdAt,
    };
  }

  return {
    id: item.id,
    stage: item?.isCompleted ? "RESOLVED" : "ISSUE_REPORTED",
    issueType: "Post-Service Issue",
    summary: rawTitle,
    serviceRecordId: item.serviceRecordId,
    category: item.category ?? "OTHER_OR_UNSPECIFIED",
    isCompleted: Boolean(item.isCompleted),
    contentOrigin: item.contentOrigin ?? "CUSTOMER_ENTERED",
    createdAt: item.createdAt,
  };
}

export function isRecoveryChecklistItem(item: any): boolean {
  return /^\[RECOVERY/i.test(String(item?.title ?? ""));
}

export function formatRecoveryTitle(
  stage: RecoveryStageKey,
  issueType: string,
  summary: string
): string {
  return `[RECOVERY | ${stage} | ${issueType}] ${summary}`.slice(0, 155);
}

export function resolveRecordProvenance(record: {
  isDemo?: boolean;
  contentOrigin?: string | null;
}): string {
  if (record?.contentOrigin === "DEMO_DATA" || record?.isDemo) {
    return "DEMO_DATA";
  }
  return record?.contentOrigin || "CUSTOMER_ENTERED";
}

export function formatCategoryLabel(category: string): string {
  const found = SERVICE_CATEGORIES.find((c) => c.value === category);
  return found ? found.label : category.replace(/_/g, " ");
}

export function formatWarrantyStatusLabel(
  warrantyExpiresAt?: string | Date | null,
  referenceDate: string = new Date().toISOString().slice(0, 10)
): { label: string; isExpired: boolean } | null {
  if (!warrantyExpiresAt) return null;
  const dateStr =
    warrantyExpiresAt instanceof Date
      ? warrantyExpiresAt.toISOString().slice(0, 10)
      : String(warrantyExpiresAt).slice(0, 10);
  if (!dateStr) return null;
  const isExpired = dateStr < referenceDate;
  return {
    label: isExpired ? `Warranty expired ${dateStr}` : `Warranty until ${dateStr}`,
    isExpired,
  };
}
