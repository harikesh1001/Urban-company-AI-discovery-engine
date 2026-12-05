export interface GroundedChecklistTemplate {
  title: string;
  guidanceText: string;
  sourceCitation: string;
  warrantyDisclaimer: string;
  contentOrigin: "SOURCED_GUIDANCE";
}

export const STANDARD_WARRANTY_DISCLAIMER =
  "Warranty, re-service, and callback eligibility depend strictly on your actual service provider or manufacturer terms. This independent prototype does not verify, extend, or grant warranty coverage.";

const CATEGORY_CHECKLISTS: Record<string, GroundedChecklistTemplate[]> = {
  AC_APPLIANCE: [
    {
      title: "Save invoice, technician notes, and model/serial photo",
      guidanceText:
        "Store the service date, parts replaced (if any), and any written warranty or callback window directly in your Service Memory notes so you do not have to search messages later.",
      sourceCitation: "General Home Appliance Record-Keeping Guidance",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
    {
      title: "Check airflow, drainage, and unusual noise after first 24 hours",
      guidanceText:
        "Observe normal cooling/operation and confirm there is no water dripping from indoor drain lines. If you notice burning smells, tripping breakers, or sparking, switch off the unit at the main breaker and contact a qualified technician.",
      sourceCitation: "General OEM Appliance Post-Service Observation Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
  ],
  HOME_CLEANING: [
    {
      title: "Inspect treated surfaces once dry and ventilate rooms",
      guidanceText:
        "Allow freshly cleaned upholstery, grout, or sealed surfaces to air dry fully before heavy use. Note any missed spots or surface sensitivities in your service record while details are fresh.",
      sourceCitation: "General Household Cleaning & Ventilation Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
    {
      title: "Record any chemical or surface-care instructions shared",
      guidanceText:
        "Save any specific care instructions (such as avoiding harsh abrasives on marble or wood) in your customer notes for future household reference.",
      sourceCitation: "General Surface Care Documentation Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
  ],
  SALON_SPA: [
    {
      title: "Note products used and any skin/hair sensitivity reactions",
      guidanceText:
        "Record product names or treatment steps that worked well—or caused irritation—so you can make informed choices before a future session.",
      sourceCitation: "General Personal Care Record-Keeping Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
  ],
  REPAIR_MAINTENANCE: [
    {
      title: "Document repaired fixtures, shut-off locations, and parts noted",
      guidanceText:
        "Save which valve, switch, or fixture was serviced and keep any spare-part packaging details or receipt links attached to this record.",
      sourceCitation: "General Home Maintenance Documentation Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
    {
      title: "Monitor joints or seals for leaks or looseness over 48 hours",
      guidanceText:
        "Check visible fittings after normal household use. For electrical faults, gas odors, or active water leaks, shut off the relevant supply if safe and contact a licensed professional.",
      sourceCitation: "General Post-Repair Safety Observation Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
  ],
  MULTI_CATEGORY: [
    {
      title: "Log each distinct task and provider note separately if needed",
      guidanceText:
        "Splitting multi-task visits into clear notes helps you track warranties and follow-ups per appliance or room without losing context.",
      sourceCitation: "General Household Maintenance Organization Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
  ],
  OTHER_OR_UNSPECIFIED: [
    {
      title: "Save key facts, reference links, and any written terms",
      guidanceText:
        "Record what was done, when it happened, and any follow-up instructions you want to remember later.",
      sourceCitation: "General Home Care Record-Keeping Practice",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
      contentOrigin: "SOURCED_GUIDANCE",
    },
  ],
};

export function getGroundedChecklistsForCategory(
  category: string
): GroundedChecklistTemplate[] {
  return CATEGORY_CHECKLISTS[category] ?? CATEGORY_CHECKLISTS.OTHER_OR_UNSPECIFIED;
}

const SAFETY_CRITICAL_PATTERNS: Array<{ pattern: RegExp; category: string }> = [
  {
    pattern: /\b(spark|sparking|electric\s*shock|burning\s*smell|smoke|fire|short\s*circuit|breaker\s*trip|exposed\s*wire|live\s*wire|rewire|circuit\s*breaker|fuse\s*box|mcb|electrical\s*panel|electrical\s*repair|wire\s*a\s*switch)\b/i,
    category: "electrical hazard or DIY electrical repair",
  },
  {
    pattern: /\b(gas\s*leak|smell\s*gas|lpg|carbon\s*monoxide|pilot\s*light|hissing\s*pipe|gas\s*valve|gas\s*line)\b/i,
    category: "gas or combustion hazard",
  },
  {
    pattern: /\b(burst\s*pipe|flooding|water\s*near\s*outlet|sewage\s*backup|ceiling\s*collapse|structural\s*crack|load[-\s]*bearing)\b/i,
    category: "plumbing or structural safety hazard",
  },
  {
    pattern: /\b(refrigerant\s*leak|compressor\s*overheat|diagnose\s*fault|why\s*is\s*it\s*shocking|repair\s*the\s*compressor)\b/i,
    category: "appliance or technical fault",
  },
];

export interface SafetyEscalationResult {
  isSafetyCritical: boolean;
  hazardCategory: string | null;
  guidanceMessage: string | null;
}

export function detectSafetyCriticalIssue(question: string): SafetyEscalationResult {
  const normalized = question.trim();
  for (const entry of SAFETY_CRITICAL_PATTERNS) {
    if (entry.pattern.test(normalized)) {
      return {
        isSafetyCritical: true,
        hazardCategory: entry.category,
        guidanceMessage:
          `This sounds like a potential ${entry.category}. This AI Companion cannot diagnose electrical, gas, plumbing, appliance, or structural faults. ` +
          "If it is safe to do so, switch off the affected appliance or main power/gas/water supply, keep people clear of the area, and contact a qualified, licensed professional or emergency service immediately.",
      };
    }
  }
  return {
    isSafetyCritical: false,
    hazardCategory: null,
    guidanceMessage: null,
  };
}
