export type BehavioralValidationCategory =
  | "CONFIRMED_EXPLICIT_REPEAT_REPORT"
  | "POSSIBLE_REPEAT_INSUFFICIENT_TEMPORAL"
  | "CONFIRMED_PROVIDER_SWITCH_REPORT"
  | "CONSIDERED_ALTERNATIVE_NO_SWITCH_ESTABLISHED"
  | "EXPLICIT_NON_RETURN_INTENTION"
  | "CONFIRMED_SUBSEQUENT_NON_RETURN"
  | "UNKNOWN_OR_AMBIGUOUS"
  | "FALSE_POSITIVE_BEHAVIORAL_CLASSIFICATION";

export interface BehavioralValidationResult {
  category: BehavioralValidationCategory;
  supportingPhrase: string | null;
  isActualPastBehavior: boolean;
  isFalsePositive: boolean;
  rationale: string;
}

export function validateBehavioralCandidate(text: string): BehavioralValidationResult {
  const lower = text.toLowerCase();

  // Check for confirmed provider switch after UC
  const switchMatch = lower.match(
    /\b(switched to|went back to|hired a local|booked from nobroker|used yes madam|called local|local electrician fixed|local plumber fixed)\b/
  );
  if (switchMatch) {
    return {
      category: "CONFIRMED_PROVIDER_SWITCH_REPORT",
      supportingPhrase: switchMatch[0],
      isActualPastBehavior: true,
      isFalsePositive: false,
      rationale: "Explicitly reports choosing a local or competitor provider.",
    };
  }

  // Check for comparison without confirmed switch (e.g., "could have hired 2 maids", "better than local")
  const compareMatch = lower.match(
    /\b(could have hired|local maids|local vendor|parlours?|competitor|nobroker|snabbit|pronto)\b/
  );
  if (compareMatch) {
    return {
      category: "CONSIDERED_ALTERNATIVE_NO_SWITCH_ESTABLISHED",
      supportingPhrase: compareMatch[0],
      isActualPastBehavior: false,
      isFalsePositive: false,
      rationale: "Compares UC against local/competitor alternative without confirming an actual subsequent switch.",
    };
  }

  // Check for explicit non-return intention ("never again", "won't book", "uninstalled")
  const nonReturnIntentMatch = lower.match(
    /\b(never again|won't book|will not book|never use|uninstalled|last time|do not use|don't use)\b/
  );
  if (nonReturnIntentMatch) {
    return {
      category: "EXPLICIT_NON_RETURN_INTENTION",
      supportingPhrase: nonReturnIntentMatch[0],
      isActualPastBehavior: false,
      isFalsePositive: false,
      rationale: "States future non-return intention or warning; does not establish 90-day subsequent-need outcome.",
    };
  }

  // Check for confirmed repeat booking with explicit temporal/multi-booking context
  const repeatExplicitMatch = lower.match(
    /\b(booked again|been using .* years|for the past \d+.*years|since \d+-\d+ years|multiple times|every month|regularly book)\b/
  );
  if (repeatExplicitMatch) {
    return {
      category: "CONFIRMED_EXPLICIT_REPEAT_REPORT",
      supportingPhrase: repeatExplicitMatch[0],
      isActualPastBehavior: true,
      isFalsePositive: false,
      rationale: "Explicitly reports past repeat UC bookings across multiple occasions/years.",
    };
  }

  // Possible repeat without temporal detail ("always use", "go to", "every time")
  const possibleRepeatMatch = lower.match(/\b(always use|go to|every time)\b/);
  if (possibleRepeatMatch) {
    return {
      category: "POSSIBLE_REPEAT_INSUFFICIENT_TEMPORAL",
      supportingPhrase: possibleRepeatMatch[0],
      isActualPastBehavior: true,
      isFalsePositive: false,
      rationale: "Suggests habitual usage, but lacks explicit 90-day or post-anchor timeline.",
    };
  }

  // False-positive keyword triggers (e.g., "local area", "local number", "years" in age/warranty, "again" in "called again")
  const falsePositiveMatch = lower.match(
    /\b(local area|local address|call again|try again|asked again|years old|warranty)\b/
  );
  if (falsePositiveMatch) {
    return {
      category: "FALSE_POSITIVE_BEHAVIORAL_CLASSIFICATION",
      supportingPhrase: falsePositiveMatch[0],
      isActualPastBehavior: false,
      isFalsePositive: true,
      rationale: "Keyword matched non-behavioral context (e.g., 'call again' to support or 'local' address).",
    };
  }

  return {
    category: "UNKNOWN_OR_AMBIGUOUS",
    supportingPhrase: null,
    isActualPastBehavior: false,
    isFalsePositive: false,
    rationale: "Insufficient explicit behavioral evidence in excerpt.",
  };
}
