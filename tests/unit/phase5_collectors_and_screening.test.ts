import { describe, it, expect } from "vitest";
import { isInstaHelpText } from "@/services/collectors/appStoreCollector";
import { screenRecordStage1 } from "@/services/screening";
import { validateBehavioralCandidate } from "@/services/behavioralValidation";

describe("Phase 5 Collectors & Stage 1 Relevance Screening", () => {
  it("detects InstaHelp-only text accurately for cohort exclusion", () => {
    expect(isInstaHelpText("Horrible InstaHelp service, arrived late")).toBe(true);
    expect(isInstaHelpText("insta help person did not arrive")).toBe(true);
    expect(isInstaHelpText("Booked Urban Company AC servicing in Delhi")).toBe(false);
  });

  it("screens out InstaHelp and short/empty reviews in Stage 1", () => {
    const insta = screenRecordStage1("InstaHelp maid was 30 minutes late today.");
    expect(insta.stage1Decision).toBe("EXCLUDE_INSTAHELP");
    expect(insta.isCoreCohortRelevant).toBe(false);

    const short = screenRecordStage1("Good app nice");
    expect(short.stage1Decision).toBe("EXCLUDE_INSUFFICIENT_CONTEXT");

    const eligible = screenRecordStage1(
      "I booked Urban Company AC servicing last month and the technician was polite and on time."
    );
    expect(eligible.stage1Decision).toBe("ELIGIBLE_STAGE_2");
    expect(eligible.isUrbanCompanySpecific).toBe(true);
    expect(eligible.isFirstHand).toBe(true);
  });

  it("validates Stage E behavioral candidates into explicit vs false-positive categories", () => {
    expect(validateBehavioralCandidate("Switched to a local electrician who fixed it for half price.").category).toBe(
      "CONFIRMED_PROVIDER_SWITCH_REPORT"
    );
    expect(validateBehavioralCandidate("I could have hired 2 local maids instead.").category).toBe(
      "CONSIDERED_ALTERNATIVE_NO_SWITCH_ESTABLISHED"
    );
    expect(validateBehavioralCandidate("Worst experience, never again.").category).toBe(
      "EXPLICIT_NON_RETURN_INTENTION"
    );
    expect(validateBehavioralCandidate("Been using Urban Company for 3-4 years, always reliable.").category).toBe(
      "CONFIRMED_EXPLICIT_REPEAT_REPORT"
    );
    expect(validateBehavioralCandidate("Support told me to call again tomorrow.").category).toBe(
      "FALSE_POSITIVE_BEHAVIORAL_CLASSIFICATION"
    );
  });
});
