import { prisma } from "@/lib/db";
import { getOrComputeCached } from "@/lib/ttlCache";
import { SYNTHETIC_SCENARIO_LIBRARY } from "@/services/syntheticScenarios";

export interface ExploratoryTheme {
  id: string;
  title: string;
  frictionCategory: string;
  uniqueSupportingRecords: number;
  denominatorUsed: number;
  provenanceBreakdown: {
    aiCandidate: number;
    deterministicFallback: number;
    offlineHeuristic: number;
  };
  drivenByOfflineHeuristic: boolean;
  topServices: Array<{ serviceCategory: string; count: number }>;
  observationStatement: string;
  hypothesisStatement: string;
  contradictoryOrPositiveCount: number;
  contradictoryOrPositiveQuotes: Array<{
    evidenceSpanId: string;
    sourceOccurrenceId: string;
    exactText: string;
    classificationSource: string;
  }>;
  evidenceLinks: Array<{
    evidenceSpanId: string;
    sourceOccurrenceId: string;
    exactText: string;
    classificationSource: string;
  }>;
  evidenceScopeNote: string;
}

export interface OpportunityEvaluation {
  id: string;
  title: string;
  targetFrictions: string[];
  supportingUniqueRecords: number;
  contradictoryOrPositiveRecords: number;
  denominatorUsed: number;
  assessmentStatus:
    | "SUPPORTED_FOR_EXPLORATION"
    | "MIXED_CHALLENGED_BY_POSITIVE_SIGNALS"
    | "INSUFFICIENT_EMPIRICAL_SUPPORT";
  observation: string;
  challengeOrCounterevidence: string;
  syntheticScenariosLinked: number;
  validationDisclaimer: string;
}

const THEME_LABELS: Record<string, { title: string; hypothesis: string }> = {
  SERVICE_QUALITY: {
    title: "Service Execution Quality & Completion Gaps",
    hypothesis:
      "Hypothesis: Structured pre-OTP room/appliance completion checklists could reduce incomplete-work complaints if adopted by professionals.",
  },
  PRICING_SURCHARGES: {
    title: "Add-On Pricing, Spare Parts & Surcharge Friction",
    hypothesis:
      "Hypothesis: In-app itemized spare-part & diagnostic rate-card approval prior to add-on work may improve billing trust.",
  },
  TIMING_DELAYS: {
    title: "Arrival Delays, Slot Rescheduling & No-Shows",
    hypothesis:
      "Hypothesis: Proactive backup-slot guarantees and live partner readiness signals could mitigate pre-arrival cancellation anxiety.",
  },
  PROFESSIONAL_CONDUCT: {
    title: "Professional Conduct & Communication Friction",
    hypothesis:
      "Hypothesis: Clearer conduct expectations and low-friction post-visit feedback loops may reduce interpersonal escalation.",
  },
  WARRANTY_SUPPORT: {
    title: "Post-Service Warranty, Refunds & Support Loops",
    hypothesis:
      "Hypothesis: Direct photo-backed warranty escalation and fast recovery callbacks may reduce post-service churn.",
  },
  APP_UX: {
    title: "App UX, Booking Flow & Support Bot Loops",
    hypothesis:
      "Hypothesis: Simplifying reschedule/refund self-service and bypassing generic bot loops could cut support friction.",
  },
  NONE_OR_PRAISE: {
    title: "Positive Service & Punctuality Signals (Counterevidence)",
    hypothesis:
      "Observation anchor: Positive reviews demonstrate baseline strengths in hygiene, punctuality, and polite execution that must not be overlooked.",
  },
  OTHER_UNCATEGORIZED: {
    title: "General / Uncategorized Home-Service Mentions",
    hypothesis:
      "Hypothesis: Ambiguous or short mentions require human qualitative review before informing product priorities.",
  },
};

export async function getEvidenceLedDiscoverySynthesis(options?: {
  excludeOfflineHeuristic?: boolean;
}) {
  const cacheKey = options?.excludeOfflineHeuristic
    ? "synthesis:non-offline:v1"
    : "synthesis:all:v1";
  return getOrComputeCached(cacheKey, 300_000, async () => {
  const classifications = await prisma.aIClassification.findMany({
    where: {
      ...(options?.excludeOfflineHeuristic
        ? { classificationSource: { not: "OFFLINE_HEURISTIC" } }
        : {}),
      sourceRecord: {
        provenanceTier: { not: "SYNTHETIC_TEST_FIXTURE" },
        isExcludedFromAnalysis: false,
        isTombstoned: false,
      },
    },
    select: {
      sourceRecordId: true,
      classificationSource: true,
      aspectTagsJson: true,
      sourceRecord: {
        select: {
          occurrences: {
            select: { id: true, source: { select: { sourceKey: true } } },
            take: 1,
          },
          evidenceSpans: {
            select: { id: true, exactText: true, spanType: true },
            take: 4,
          },
        },
      },
    },
  });

  const uniqueCorpusIds = new Set(classifications.map((c) => c.sourceRecordId));
  const denominatorUsed = uniqueCorpusIds.size;

  type Bucket = {
    frictionCategory: string;
    recordIds: Set<string>;
    aiIds: Set<string>;
    fbIds: Set<string>;
    offlineIds: Set<string>;
    services: Record<string, number>;
    positiveRecordIds: Set<string>;
    evidenceLinks: ExploratoryTheme["evidenceLinks"];
    counterQuotes: ExploratoryTheme["contradictoryOrPositiveQuotes"];
  };

  const buckets = new Map<string, Bucket>();
  const globalPositiveIds = new Set<string>();

  for (const c of classifications) {
    const tags = Array.isArray(c.aspectTagsJson) ? (c.aspectTagsJson as any[]) : [];
    const occId = c.sourceRecord.occurrences[0]?.id ?? "";
    const spans = c.sourceRecord.evidenceSpans ?? [];
    const srcType = c.classificationSource;

    const hasPosTag = tags.some((t) => t.aspectSentiment === "POSITIVE");
    if (hasPosTag) globalPositiveIds.add(c.sourceRecordId);

    for (const t of tags) {
      const friction = t.frictionCategory || "OTHER_UNCATEGORIZED";
      if (!buckets.has(friction)) {
        buckets.set(friction, {
          frictionCategory: friction,
          recordIds: new Set(),
          aiIds: new Set(),
          fbIds: new Set(),
          offlineIds: new Set(),
          services: {},
          positiveRecordIds: new Set(),
          evidenceLinks: [],
          counterQuotes: [],
        });
      }
      const b = buckets.get(friction)!;
      b.recordIds.add(c.sourceRecordId);
      if (srcType === "AI_CANDIDATE") b.aiIds.add(c.sourceRecordId);
      else if (srcType === "OFFLINE_HEURISTIC") b.offlineIds.add(c.sourceRecordId);
      else b.fbIds.add(c.sourceRecordId);

      if (t.serviceCategory) {
        b.services[t.serviceCategory] = (b.services[t.serviceCategory] ?? 0) + 1;
      }
      if (t.aspectSentiment === "POSITIVE" || t.aspectSentiment === "MIXED") {
        b.positiveRecordIds.add(c.sourceRecordId);
      }

      for (const sp of spans) {
        if (
          (sp.spanType === "PRAISE" || sp.spanType === "COUNTEREVIDENCE_CONTEXT") &&
          occId &&
          b.counterQuotes.length < 3 &&
          !b.counterQuotes.some((q) => q.evidenceSpanId === sp.id)
        ) {
          b.counterQuotes.push({
            evidenceSpanId: sp.id,
            sourceOccurrenceId: occId,
            exactText: sp.exactText,
            classificationSource: srcType,
          });
        } else if (
          occId &&
          b.evidenceLinks.length < 4 &&
          !b.evidenceLinks.some((l) => l.evidenceSpanId === sp.id)
        ) {
          b.evidenceLinks.push({
            evidenceSpanId: sp.id,
            sourceOccurrenceId: occId,
            exactText: sp.exactText,
            classificationSource: srcType,
          });
        }
      }
    }
  }

  const themes: ExploratoryTheme[] = Array.from(buckets.values())
    .sort((a, b) => b.recordIds.size - a.recordIds.size)
    .map((b) => {
      const meta = THEME_LABELS[b.frictionCategory] ?? {
        title: `Exploratory Theme: ${b.frictionCategory.replace(/_/g, " ")}`,
        hypothesis: "Hypothesis: Requires human-reviewed synthesis before product commitment.",
      };
      const topServices = Object.entries(b.services)
        .sort((x, y) => y[1] - x[1])
        .slice(0, 3)
        .map(([serviceCategory, count]) => ({ serviceCategory, count }));

      return {
        id: `theme-${b.frictionCategory.toLowerCase()}`,
        title: meta.title,
        frictionCategory: b.frictionCategory,
        uniqueSupportingRecords: b.recordIds.size,
        denominatorUsed,
        provenanceBreakdown: {
          aiCandidate: b.aiIds.size,
          deterministicFallback: b.fbIds.size,
          offlineHeuristic: b.offlineIds.size,
        },
        drivenByOfflineHeuristic:
          b.recordIds.size > 0 && b.offlineIds.size / b.recordIds.size > 0.75,
        topServices,
        observationStatement: `Observed in ${b.recordIds.size} of ${denominatorUsed} processed empirical records (AI: ${b.aiIds.size}, Offline Heuristic: ${b.offlineIds.size}, Prior Fallback: ${b.fbIds.size}). Not a population-level prevalence estimate.`,
        hypothesisStatement: meta.hypothesis,
        contradictoryOrPositiveCount: b.positiveRecordIds.size,
        contradictoryOrPositiveQuotes: b.counterQuotes,
        evidenceLinks: b.evidenceLinks,
        evidenceScopeNote:
          "Empirical non-synthetic corpus only. Synthetic scenarios are excluded from counts and rankings.",
      };
    });

  const countForFrictions = (frictions: string[]) => {
    const ids = new Set<string>();
    for (const f of frictions) {
      const b = buckets.get(f);
      if (b) {
        for (const id of b.recordIds) ids.add(id);
      }
    }
    return ids.size;
  };

  const candidates: Array<{
    id: string;
    title: string;
    targetFrictions: string[];
    synDomains: string[];
    challengeText: string;
  }> = [
    {
      id: "opp-home-care-companion",
      title: "Home Care & Recovery Companion",
      targetFrictions: ["SERVICE_QUALITY", "WARRANTY_SUPPORT"],
      synDomains: ["HOME_CLEANING", "AC_SERVICING", "POST_SERVICE_COMPLAINTS", "REPEAT_BOOKING"],
      challengeText:
        "Challenged by strong positive baseline reviews where customers already report smooth completion without needing an extra companion workflow; requires behavioral validation rather than synthetic scenario count.",
    },
    {
      id: "opp-pricing-transparency",
      title: "Pre-Visit Pricing & Rate-Card Transparency",
      targetFrictions: ["PRICING_SURCHARGES"],
      synDomains: ["APPLIANCE_REPAIR", "PRICING_ADD_ONS"],
      challengeText:
        "Some pricing complaints stem from genuine hardware failures requiring spare parts; rate-card UX alone cannot eliminate legitimate repair cost variance.",
    },
    {
      id: "opp-warranty-fast-track",
      title: "Direct Warranty & Damage Resolution Fast-Track",
      targetFrictions: ["WARRANTY_SUPPORT", "APP_UX"],
      synDomains: ["PLUMBING_ELECTRICAL", "POST_SERVICE_COMPLAINTS", "REFUNDS_RESOLUTION"],
      challengeText:
        "Fast-track claims require operational SLA capacity and fraud guardrails; public review samples over-represent negative escalation extremes.",
    },
  ];

  const opportunityEvaluations: OpportunityEvaluation[] = candidates.map((c) => {
    const supportingUniqueRecords = countForFrictions(c.targetFrictions);
    const positiveCount = globalPositiveIds.size;
    const status: OpportunityEvaluation["assessmentStatus"] =
      supportingUniqueRecords === 0
        ? "INSUFFICIENT_EMPIRICAL_SUPPORT"
        : positiveCount > supportingUniqueRecords
          ? "MIXED_CHALLENGED_BY_POSITIVE_SIGNALS"
          : "SUPPORTED_FOR_EXPLORATION";

    return {
      id: c.id,
      title: c.title,
      targetFrictions: c.targetFrictions,
      supportingUniqueRecords,
      contradictoryOrPositiveRecords: positiveCount,
      denominatorUsed,
      assessmentStatus: status,
      observation: `${supportingUniqueRecords} unique empirical records (of ${denominatorUsed} processed) contain matching friction signals, alongside ${positiveCount} records expressing positive counterevidence.`,
      challengeOrCounterevidence: c.challengeText,
      syntheticScenariosLinked: SYNTHETIC_SCENARIO_LIBRARY.filter((s) =>
        c.synDomains.includes(s.domain)
      ).length,
      validationDisclaimer:
        "Synthetic scenarios are prototyping aids only and do NOT validate or rank product opportunities.",
    };
  });

  return {
    denominatorUsed,
    themes,
    opportunityEvaluations,
    syntheticScenarios: SYNTHETIC_SCENARIO_LIBRARY,
    syntheticDisclaimer:
      "Synthetic scenarios are explicitly non-empirical design probes and are excluded from all SourceRecord denominators and pain-point percentages.",
  };
  });
}
