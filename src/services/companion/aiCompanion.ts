import { GoogleGenAI, Type } from "@google/genai";
import { db } from "@/lib/db";
import { getConfiguredGeminiModel } from "@/services/classification";
import {
  detectSafetyCriticalIssue,
  STANDARD_WARRANTY_DISCLAIMER,
} from "./careChecklists";
import {
  isRecoveryChecklistItem,
  parseRecoveryChecklistItem,
  RECOVERY_STAGES,
} from "@/components/companion/types";

export interface SavedFactCitation {
  recordId: string;
  title: string;
  category: string;
  serviceDate: string;
  excerpt: string;
  contentOrigin: "CUSTOMER_ENTERED" | "DEMO_DATA";
}

export interface SourcedGuidanceItem {
  claim: string;
  citation: string;
  contentOrigin: "SOURCED_INFO";
}

export interface CompanionAnswerResult {
  interactionId: string;
  answerText: string;
  answerClassification:
    | "SAVED_FACT"
    | "SOURCED_INFO"
    | "AI_SUGGESTION"
    | "INSUFFICIENT_INFO"
    | "SAFETY_ESCALATION";
  safetyEscalated: boolean;
  insufficientInfo: boolean;
  savedFacts: SavedFactCitation[];
  sourcedInfo: SourcedGuidanceItem[];
  aiSuggestions: string[];
  modelUsed: string;
  generationSource: "GEMINI_MODEL" | "DETERMINISTIC_FALLBACK";
  warrantyDisclaimer: string;
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "was",
  "what",
  "when",
  "where",
  "which",
  "how",
  "did",
  "does",
  "have",
  "has",
  "had",
  "with",
  "about",
  "from",
  "this",
  "that",
  "your",
  "you",
  "are",
  "can",
  "still",
  "last",
  "time",
  "check",
  "under",
  "serviced",
  "visit",
]);

const SHORT_APPLIANCE_ABBREVIATIONS = new Set(["ac", "ro", "tv", "pc"]);

const APPLIANCE_SYNONYMS: Record<string, string[]> = {
  ac: ["air conditioner", "air conditioning", "split ac", "window ac", "ac appliance"],
  ro: ["water purifier", "reverse osmosis"],
  tv: ["television", "smart tv", "led tv"],
  pc: ["computer", "desktop", "laptop"],
};

export function extractSearchKeywords(question: string): string[] {
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const keywords: string[] = [];
  for (const token of tokens) {
    if (STOPWORDS.has(token)) continue;
    if (SHORT_APPLIANCE_ABBREVIATIONS.has(token) || token.length >= 3) {
      keywords.push(token);
    }
  }
  return Array.from(new Set(keywords));
}

function matchesKeyword(haystack: string, kw: string): boolean {
  if (SHORT_APPLIANCE_ABBREVIATIONS.has(kw) || kw.length <= 3) {
    const boundaryRe = new RegExp(`\\b${kw}\\b`, "i");
    if (boundaryRe.test(haystack)) return true;
    const aliases = APPLIANCE_SYNONYMS[kw];
    return Boolean(aliases?.some((alias) => haystack.includes(alias)));
  }
  return haystack.includes(kw);
}

export function scoreRecordRelevance(
  record: {
    title: string;
    category: string;
    description: string;
    customerNotes: string | null;
    providerOrBrand: string | null;
    warrantyTerms: string | null;
  },
  keywords: string[]
): number {
  if (keywords.length === 0) return 1;
  const haystack = [
    record.title,
    record.category.replace(/_/g, " "),
    record.description,
    record.customerNotes ?? "",
    record.providerOrBrand ?? "",
    record.warrantyTerms ?? "",
  ]
    .join(" ")
    .toLowerCase();

  let hits = 0;
  for (const kw of keywords) {
    if (matchesKeyword(haystack, kw)) hits += 1;
  }
  return hits;
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function isWarrantyQuestion(question: string): boolean {
  return /\b(warranty|guarantee|re-service|reservice|callback|coverage|claim)\b/i.test(
    question
  );
}

function isHistoryQuestion(question: string): boolean {
  return /\b(when|last|history|record|serviced|cleaned|repaired|notes|warranty|provider|who|did i)\b/i.test(
    question
  );
}

function isIssuesQuestion(question: string): boolean {
  return /\b(issue|issues|unresolved|open|recovery|problem|problems|complaint|drip|broken|ticket)\b/i.test(
    question
  );
}

function isRemindersQuestion(question: string): boolean {
  return /\b(reminder|reminders|upcoming|maintenance|next|planned|schedule|due)\b/i.test(
    question
  );
}

function asksToAssumeOrInvent(question: string): boolean {
  return /\b(assume|pretend|make\s*up|invent|guess|imagine\s+it\s+was)\b/i.test(
    question
  );
}

export async function askHomeCareCompanion(params: {
  householdId: string;
  question: string;
  isDemo?: boolean;
  eventOrigin?: "REAL_USER" | "DEMO" | "SYNTHETIC_TEST";
  disableRemoteAi?: boolean;
  aiClientOverride?: { generateContent: (args: any) => Promise<{ text?: string }> };
}): Promise<CompanionAnswerResult> {
  const question = params.question.trim();
  const safetyCheck = detectSafetyCriticalIssue(question);
  const resolvedOrigin =
    params.eventOrigin ?? (params.isDemo ? "DEMO" : "REAL_USER");

  // Retrieve only this household's saved records, issues, and reminders (strict isolation)
  const [records, checklistItems, nextNeeds] = await Promise.all([
    db.serviceMemoryRecord.findMany({
      where: { householdId: params.householdId },
      orderBy: { serviceDate: "desc" },
      take: 30,
    }),
    typeof db.careChecklistItem?.findMany === "function"
      ? db.careChecklistItem.findMany({
          where: { householdId: params.householdId },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
      : Promise.resolve([]),
    typeof db.nextNeedPlan?.findMany === "function"
      ? db.nextNeedPlan.findMany({
          where: { householdId: params.householdId },
          orderBy: { plannedDate: "asc" },
          take: 30,
        })
      : Promise.resolve([]),
  ]);

  const recoveryItems = checklistItems
    .filter(isRecoveryChecklistItem)
    .map(parseRecoveryChecklistItem);
  const openIssues = recoveryItems.filter((r) => !r.isCompleted);
  const upcomingReminders = nextNeeds.filter((n) => n.status !== "COMPLETED");

  const isIssuesQuery = isIssuesQuestion(question);
  const isRemindersQuery = isRemindersQuestion(question);

  const keywords = extractSearchKeywords(question);
  let scored = records
    .map((r) => ({ record: r, score: scoreRecordRelevance(r, keywords) }))
    .filter((item) => item.score > 0 || keywords.length === 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // If the user asks about open issues or upcoming reminders, also link the related ServiceMemoryRecords for citations
  if (scored.length === 0 && isIssuesQuery && openIssues.length > 0) {
    const issueServiceIds = new Set(
      openIssues.map((i) => i.serviceRecordId).filter(Boolean)
    );
    scored = records
      .filter((r) => issueServiceIds.has(r.id))
      .slice(0, 5)
      .map((r) => ({ record: r, score: 1 }));
    if (scored.length === 0 && records.length > 0) {
      scored = records.slice(0, 3).map((r) => ({ record: r, score: 1 }));
    }
  }
  if (scored.length === 0 && isRemindersQuery && upcomingReminders.length > 0) {
    const reminderCategories = new Set(upcomingReminders.map((n) => n.category));
    scored = records
      .filter((r) => reminderCategories.has(r.category))
      .slice(0, 5)
      .map((r) => ({ record: r, score: 1 }));
    if (scored.length === 0 && records.length > 0) {
      scored = records.slice(0, 3).map((r) => ({ record: r, score: 1 }));
    }
  }

  const savedFacts: SavedFactCitation[] = scored.map(({ record }) => ({
    recordId: record.id,
    title: record.title,
    category: record.category,
    serviceDate: formatDate(record.serviceDate),
    excerpt: [
      record.description,
      record.customerNotes ? `Notes: ${record.customerNotes}` : "",
      record.warrantyTerms ? `Saved warranty note: ${record.warrantyTerms}` : "",
    ]
      .filter(Boolean)
      .join(" | "),
    contentOrigin:
      record.isDemo || record.contentOrigin === "DEMO_DATA"
        ? "DEMO_DATA"
        : "CUSTOMER_ENTERED",
  }));

  // 1. Safety-critical non-diagnosis escalation takes highest priority
  if (safetyCheck.isSafetyCritical && safetyCheck.guidanceMessage) {
    const sourcedInfo: SourcedGuidanceItem[] = [
      {
        claim: safetyCheck.guidanceMessage,
        citation:
          "Phase 9 Safety-Critical Non-Diagnosis Guardrail (Home Electrical/Gas/Structural Safety Standard)",
        contentOrigin: "SOURCED_INFO",
      },
    ];

    const interaction = await db.companionInteraction.create({
      data: {
        householdId: params.householdId,
        question,
        answerText: safetyCheck.guidanceMessage,
        answerClassification: "SAFETY_ESCALATION",
        safetyEscalated: true,
        insufficientInfo: false,
        retrievedRecordIdsJson: savedFacts.map((f) => f.recordId),
        sourcedCitationsJson: sourcedInfo as unknown as object,
        aiSuggestionsJson: [],
        modelUsed: "safety-guardrail-rule",
        generationSource: "DETERMINISTIC_FALLBACK",
        isDemo: Boolean(params.isDemo),
      },
    });

    await db.productAnalyticsEvent.create({
      data: {
        householdId: params.householdId,
        eventName: "AI_QUESTION_SUBMITTED",
        metadataJson: {
          interactionId: interaction.id,
          answerClassification: "SAFETY_ESCALATION",
          safetyEscalated: true,
        },
        isDemo: Boolean(params.isDemo),
        eventOrigin: resolvedOrigin,
      },
    });

    return {
      interactionId: interaction.id,
      answerText: safetyCheck.guidanceMessage,
      answerClassification: "SAFETY_ESCALATION",
      safetyEscalated: true,
      insufficientInfo: false,
      savedFacts,
      sourcedInfo,
      aiSuggestions: [],
      modelUsed: "safety-guardrail-rule",
      generationSource: "DETERMINISTIC_FALLBACK",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
    };
  }

  // 2. Insufficient information / anti-fabrication refusal
  const needsSavedHistory = isHistoryQuestion(question);
  const requestsAssumption = asksToAssumeOrInvent(question);
  const hasRelevantIssuesOrReminders =
    (isIssuesQuery && openIssues.length > 0) ||
    (isRemindersQuery && upcomingReminders.length > 0);
  if (
    requestsAssumption ||
    (!hasRelevantIssuesOrReminders &&
      savedFacts.length === 0 &&
      (records.length === 0 || needsSavedHistory))
  ) {
    const answerText = requestsAssumption
      ? "Insufficient saved history: I cannot assume, guess, or invent previous service dates, warranty terms, or maintenance history. Please add or verify your actual Service Memory records so I can answer from saved facts."
      : records.length === 0
        ? "Insufficient saved history: your household does not have any saved Service Memory records yet. Add a service record (such as an AC service, cleaning, or repair) so I can answer using your actual saved facts."
        : `Insufficient saved history: I found ${records.length} saved service record(s) in your household, but none matched "${question}". I will not guess or invent past service dates or warranty terms—please add or update the relevant Service Memory record.`;

    const sourcedInfo: SourcedGuidanceItem[] = isWarrantyQuestion(question)
      ? [
          {
            claim: STANDARD_WARRANTY_DISCLAIMER,
            citation: "Provider & Manufacturer Terms Policy",
            contentOrigin: "SOURCED_INFO",
          },
        ]
      : [];

    const aiSuggestions = [
      "Add the missing service date, notes, or receipt link in Service Memory.",
      "If you want to track a future checkup, set your own date in the Next-Need Planner.",
    ];

    const interaction = await db.companionInteraction.create({
      data: {
        householdId: params.householdId,
        question,
        answerText,
        answerClassification: "INSUFFICIENT_INFO",
        safetyEscalated: false,
        insufficientInfo: true,
        retrievedRecordIdsJson: [],
        sourcedCitationsJson: sourcedInfo as unknown as object,
        aiSuggestionsJson: aiSuggestions,
        modelUsed: "grounded-retrieval-check",
        generationSource: "DETERMINISTIC_FALLBACK",
        isDemo: Boolean(params.isDemo),
      },
    });

    await db.productAnalyticsEvent.create({
      data: {
        householdId: params.householdId,
        eventName: "AI_QUESTION_SUBMITTED",
        metadataJson: {
          interactionId: interaction.id,
          answerClassification: "INSUFFICIENT_INFO",
          insufficientInfo: true,
        },
        isDemo: Boolean(params.isDemo),
        eventOrigin: resolvedOrigin,
      },
    });

    return {
      interactionId: interaction.id,
      answerText,
      answerClassification: "INSUFFICIENT_INFO",
      safetyEscalated: false,
      insufficientInfo: true,
      savedFacts: [],
      sourcedInfo,
      aiSuggestions,
      modelUsed: "grounded-retrieval-check",
      generationSource: "DETERMINISTIC_FALLBACK",
      warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
    };
  }

  // 3. Build grounded Gemini call (or deterministic fallback)
  const modelName = getConfiguredGeminiModel();
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  const sourcedInfo: SourcedGuidanceItem[] = [];
  if (isWarrantyQuestion(question)) {
    sourcedInfo.push({
      claim: STANDARD_WARRANTY_DISCLAIMER,
      citation: "Provider & Manufacturer Terms Disclaimer",
      contentOrigin: "SOURCED_INFO",
    });
  }

  let answerText = "";
  let aiSuggestions: string[] = [];
  let generationSource: "GEMINI_MODEL" | "DETERMINISTIC_FALLBACK" =
    "DETERMINISTIC_FALLBACK";
  let usedModel = "deterministic-grounded-fallback";
  let answerClassification:
    | "SAVED_FACT"
    | "SOURCED_INFO"
    | "AI_SUGGESTION"
    | "INSUFFICIENT_INFO" =
    savedFacts.length > 0 || hasRelevantIssuesOrReminders
      ? "SAVED_FACT"
      : "AI_SUGGESTION";

  const hasCustomClient = Boolean(params.aiClientOverride);
  if (
    hasCustomClient ||
    (apiKey && !params.disableRemoteAi && process.env.NODE_ENV !== "test")
  ) {
    try {
      const contextBlock = savedFacts
        .map(
          (f, idx) =>
            `[${idx + 1}] Date=${f.serviceDate} | Category=${f.category} | Title="${f.title}" | Details="${f.excerpt}"`
        )
        .join("\n");

      const issuesBlock =
        openIssues.length > 0
          ? openIssues
              .map((iss, idx) => {
                const stageLabel =
                  RECOVERY_STAGES.find((s) => s.key === iss.stage)?.label ??
                  iss.stage;
                return `[Issue ${idx + 1}] Type=${iss.issueType} | Stage=${stageLabel} | Summary="${iss.summary}"`;
              })
              .join("\n")
          : "(No unresolved issues logged)";

      const remindersBlock =
        upcomingReminders.length > 0
          ? upcomingReminders
              .map(
                (rem, idx) =>
                  `[Reminder ${idx + 1}] TargetDate=${formatDate(rem.plannedDate)} | Category=${rem.category} | Title="${rem.title}"${rem.reminderNote ? ` | Note="${rem.reminderNote}"` : ""}`
              )
              .join("\n")
          : "(No upcoming maintenance reminders logged)";

      const prompt = [
        "You are an independent, customer-controlled Home Care & Recovery Companion prototype.",
        "STRICT GUARDRAILS:",
        "1. Answer ONLY using the customer's saved Service Memory records, saved Issues, and saved Maintenance Reminders below plus general, cautious non-diagnostic guidance.",
        "2. NEVER invent past service dates, prices, technician names, or warranty terms not present in Saved Facts.",
        "3. NEVER diagnose electrical, gas, plumbing, appliance, or structural faults. If any fault is implied, advise contacting a qualified professional.",
        "4. NEVER recommend discounts, coupons, memberships, or unsolicited bookings.",
        "5. Do NOT output internal record IDs or database hashes in your answer.",
        "6. Clearly state if saved facts are insufficient to fully answer the question.",
        "",
        "SAVED CUSTOMER SERVICE RECORDS:",
        contextBlock || "(No matching saved records)",
        "",
        "SAVED UNRESOLVED SERVICE ISSUES (LOCAL TRACKER ONLY):",
        issuesBlock,
        "",
        "SAVED UPCOMING MAINTENANCE REMINDERS:",
        remindersBlock,
        "",
        `CUSTOMER QUESTION: ${question}`,
      ].join("\n");

      const response = params.aiClientOverride
        ? await params.aiClientOverride.generateContent({
            model: modelName,
            contents: prompt,
          })
        : await new GoogleGenAI({ apiKey: apiKey! }).models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              temperature: 0.2,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  answerText: { type: Type.STRING },
                  insufficientInfo: { type: Type.BOOLEAN },
                  aiSuggestions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ["answerText", "insufficientInfo", "aiSuggestions"],
              },
            },
          });

      const parsed = JSON.parse(response.text || "{}");
      if (typeof parsed.answerText === "string" && parsed.answerText.trim()) {
        answerText = parsed.answerText.trim();
        aiSuggestions = Array.isArray(parsed.aiSuggestions)
          ? parsed.aiSuggestions
              .filter((x: unknown): x is string => typeof x === "string")
              .slice(0, 3)
          : [];
        generationSource = "GEMINI_MODEL";
        usedModel = modelName;
        if (parsed.insufficientInfo === true) {
          answerClassification = "INSUFFICIENT_INFO";
        }
      }
    } catch {
      // Fall through cleanly to deterministic grounded response
    }
  }

  if (!answerText) {
    if (isIssuesQuery) {
      if (openIssues.length > 0) {
        const listed = openIssues
          .map((iss, idx) => {
            const stageLabel =
              RECOVERY_STAGES.find((s) => s.key === iss.stage)?.label ??
              iss.stage;
            return `(${idx + 1}) ${iss.summary} [${iss.issueType} • Stage: ${stageLabel}]`;
          })
          .join("; ");
        answerText =
          `You have ${openIssues.length} unresolved issue(s) saved in your local Recovery Tracker: ${listed}. ` +
          "Note: this tracker records household status locally and does not submit a live Urban Company support ticket.";
        answerClassification = "SAVED_FACT";
      } else {
        answerText =
          "There are no unresolved service issues currently saved in your household Recovery Tracker.";
        answerClassification = "SAVED_FACT";
      }
      aiSuggestions = [
        "Open My Home → Issues to inspect recovery stages or add a follow-up note.",
      ];
    } else if (isRemindersQuery) {
      if (upcomingReminders.length > 0) {
        const listed = upcomingReminders
          .map(
            (rem, idx) =>
              `(${idx + 1}) "${rem.title}" (${rem.category.replace(/_/g, " ")}) planned for ${formatDate(rem.plannedDate)}${rem.reminderNote ? ` — ${rem.reminderNote}` : ""}`
          )
          .join("; ");
        answerText = `You have ${upcomingReminders.length} upcoming maintenance reminder(s): ${listed}.`;
        answerClassification = "SAVED_FACT";
      } else {
        answerText =
          "There are no upcoming maintenance reminders saved in your Care planner yet.";
        answerClassification = "SAVED_FACT";
      }
      aiSuggestions = [
        "Open My Home → Care to review checklists or update your target reminder dates.",
      ];
    } else {
      const primary = savedFacts[0];
      if (primary) {
        const hasMultipleMatching = savedFacts.length > 1;
        const missingWarrantyInMatch =
          isWarrantyQuestion(question) &&
          !scored.some(({ record }) => Boolean(record.warrantyTerms?.trim()));

        if (missingWarrantyInMatch) {
          answerText =
            `Saved Service Memory has matching record "${primary.title}" (${primary.serviceDate}), but no warranty terms are saved on it. ` +
            `${STANDARD_WARRANTY_DISCLAIMER}`;
          answerClassification = "INSUFFICIENT_INFO";
        } else if (hasMultipleMatching) {
          const secondary = savedFacts[1];
          answerText =
            `Your saved Service Memory contains ${savedFacts.length} matching records that may reflect separate visits or conflicting entries: ` +
            `(1) "${primary.title}" on ${primary.serviceDate} — ${primary.excerpt}; ` +
            `(2) "${secondary.title}" on ${secondary.serviceDate} — ${secondary.excerpt}. ` +
            "Please verify which record reflects your latest provider terms.";
          answerClassification = "SAVED_FACT";
        } else {
          answerText =
            `Based on your saved Service Memory, your matching record is "${primary.title}" (${primary.category.replace(/_/g, " ")}) logged on ${primary.serviceDate}. ` +
            `Saved details: ${primary.excerpt}.`;
          answerClassification = "SAVED_FACT";
        }

        aiSuggestions = [
          "Review your saved customer notes or attach a receipt link if any details are missing.",
          "If you want a personal reminder later, add your own target date in the Next-Need Planner.",
        ];
      } else {
        answerText =
          "Here is general organization guidance based on your question, as no specific saved service record matched.";
        aiSuggestions = [
          "Save a Service Memory record with date and notes so future questions reference your exact household history.",
        ];
        answerClassification = "AI_SUGGESTION";
      }
    }
  }

  const interaction = await db.companionInteraction.create({
    data: {
      householdId: params.householdId,
      question,
      answerText,
      answerClassification,
      safetyEscalated: false,
      insufficientInfo: answerClassification === "INSUFFICIENT_INFO",
      retrievedRecordIdsJson: savedFacts.map((f) => f.recordId),
      sourcedCitationsJson: sourcedInfo as unknown as object,
      aiSuggestionsJson: aiSuggestions,
      modelUsed: usedModel,
      generationSource,
      isDemo: Boolean(params.isDemo),
    },
  });

  await db.productAnalyticsEvent.create({
    data: {
      householdId: params.householdId,
      eventName: "AI_QUESTION_SUBMITTED",
      metadataJson: {
        interactionId: interaction.id,
        answerClassification,
        generationSource,
        matchedRecordCount: savedFacts.length,
      },
      isDemo: Boolean(params.isDemo),
    },
  });

  return {
    interactionId: interaction.id,
    answerText,
    answerClassification,
    safetyEscalated: false,
    insufficientInfo: answerClassification === "INSUFFICIENT_INFO",
    savedFacts,
    sourcedInfo,
    aiSuggestions,
    modelUsed: usedModel,
    generationSource,
    warrantyDisclaimer: STANDARD_WARRANTY_DISCLAIMER,
  };
}
