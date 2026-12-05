export interface Stage1ScreenResult {
  isUrbanCompanySpecific: boolean;
  isFirstHand: boolean;
  isInstaHelpOnly: boolean;
  isCoreCohortRelevant: boolean;
  hasSufficientContext: boolean;
  stage1Decision: "ELIGIBLE_STAGE_2" | "EXCLUDE_INSTAHELP" | "EXCLUDE_INSUFFICIENT_CONTEXT";
}

export interface MultiStageScreenResult extends Stage1ScreenResult {
  stageCBroadRelevance: "UC_OR_HOME_SERVICES" | "OFF_TOPIC";
  stageDExperienceType:
    | "COMPLETED_SERVICE"
    | "BOOKING_OR_CANCELLATION"
    | "SUPPORT_OR_REFUND"
    | "APP_UX"
    | "UNCLEAR_EXPERIENCE";
  stageEBehavioralSignal:
    | "EXPLICIT_REPEAT"
    | "EXPLICIT_NON_RETURN"
    | "EXPLICIT_SWITCHING"
    | "UNKNOWN_BEHAVIOR";
}

export function screenRecordStage1(text: string): Stage1ScreenResult {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  const isInstaHelpOnly = /\b(insta\s*help|instahelp|insta\s*service)\b/i.test(lower);
  const isUrbanCompanySpecific =
    /\b(urban\s*company|urbancompany|urbanclap|uc|ria)\b/i.test(lower) ||
    trimmed.length >= 25;
  const isFirstHand =
    /\b(i|my|me|we|our|booked|called|hired|technician|beautician|plumber|electrician|service)\b/i.test(
      lower
    );
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const hasSufficientContext = trimmed.length >= 30 && wordCount >= 5;

  if (isInstaHelpOnly) {
    return {
      isUrbanCompanySpecific,
      isFirstHand,
      isInstaHelpOnly: true,
      isCoreCohortRelevant: false,
      hasSufficientContext,
      stage1Decision: "EXCLUDE_INSTAHELP",
    };
  }

  if (!hasSufficientContext) {
    return {
      isUrbanCompanySpecific,
      isFirstHand,
      isInstaHelpOnly: false,
      isCoreCohortRelevant: false,
      hasSufficientContext: false,
      stage1Decision: "EXCLUDE_INSUFFICIENT_CONTEXT",
    };
  }

  return {
    isUrbanCompanySpecific,
    isFirstHand,
    isInstaHelpOnly: false,
    isCoreCohortRelevant: true,
    hasSufficientContext: true,
    stage1Decision: "ELIGIBLE_STAGE_2",
  };
}

export function screenMultiStage(text: string): MultiStageScreenResult {
  const s1 = screenRecordStage1(text);
  const lower = text.toLowerCase();

  const stageCBroadRelevance =
    s1.isUrbanCompanySpecific ||
    /\b(ac|clean|plumber|electrician|salon|massage|carpenter|repair|appliance|maid|housekeeping)\b/.test(
      lower
    )
      ? "UC_OR_HOME_SERVICES"
      : "OFF_TOPIC";

  let stageDExperienceType: MultiStageScreenResult["stageDExperienceType"] =
    "UNCLEAR_EXPERIENCE";
  if (/\b(chatbot|ria|customer care|refund|support|ticket|helpline|wallet)\b/.test(lower)) {
    stageDExperienceType = "SUPPORT_OR_REFUND";
  } else if (/\b(cancel|cancelled|reschedule|slot|booking failed|location)\b/.test(lower)) {
    stageDExperienceType = "BOOKING_OR_CANCELLATION";
  } else if (/\b(app|login|ui|update|payment|crash|interface)\b/.test(lower) && !/\b(technician|beautician|plumber|electrician|cleaner)\b/.test(lower)) {
    stageDExperienceType = "APP_UX";
  } else if (/\b(technician|beautician|plumber|electrician|cleaner|work|service|repair|massage|cleaning)\b/.test(lower)) {
    stageDExperienceType = "COMPLETED_SERVICE";
  }

  let stageEBehavioralSignal: MultiStageScreenResult["stageEBehavioralSignal"] =
    "UNKNOWN_BEHAVIOR";
  if (/\b(never again|won't book|will not book|uninstalled|last time)\b/.test(lower)) {
    stageEBehavioralSignal = "EXPLICIT_NON_RETURN";
  } else if (/\b(switched|local|another app|nobroker|yes madam|snabbit|pronto)\b/.test(lower)) {
    stageEBehavioralSignal = "EXPLICIT_SWITCHING";
  } else if (/\b(years|always use|go to|every time|regularly|again and again|booked again)\b/.test(lower)) {
    stageEBehavioralSignal = "EXPLICIT_REPEAT";
  }

  return {
    ...s1,
    stageCBroadRelevance,
    stageDExperienceType,
    stageEBehavioralSignal,
  };
}
