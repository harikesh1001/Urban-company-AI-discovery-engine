import Papa from "papaparse";
import { FeedbackRecordDto, ClassificationDto, GoldenRecordDto, HumanCorrectionDto, EvaluationRunDto } from "@/types";

/**
 * Formats and generates an RFC-4180 compliant CSV string for the Source Inventory.
 */
export function generateSourceInventoryCsv(records: FeedbackRecordDto[]): string {
  const data = records.map((r) => ({
    Record_ID: r.id,
    Collection_Date: r.collectionDate,
    Publication_Date: r.publicationDate || "Unstated",
    Source_Type: r.sourceType,
    Collection_Method: r.collectionMethod || "MANUAL_ENTRY",
    Source_URL: r.sourceUrl || "N/A",
    Author_Pseudonym: r.authorPseudonym || "Anonymous",
    Content_Hash_SHA256: r.contentHash,
    Taxonomy_Category: r.provenanceStatus,
    Verification_Status: r.verificationStatus || (r.isUnverified ? "UNVERIFIED" : "VERIFIED"),
    Verification_Method: r.verificationMethod || (r.isUnverified ? "UNVERIFIED" : "RECORD_METADATA"),
    Verification_Reason: r.verificationReason || "N/A",
    Access_Limitations: r.accessLimitations || "N/A",
    Concordance_Outcome: r.concordanceOutcome || "NOT_EVALUATED",
    Concordance_Notes: r.concordanceNotes || "N/A",
    Is_Duplicate: r.isDuplicate ? "YES" : "NO",
    Is_Excluded_From_Analysis: r.isExcludedFromAnalysis ? "YES" : "NO",
    Exclusion_Reason: r.exclusionReason || "N/A",
    Excluded_By: r.excludedBy || "N/A",
    Is_Flagged_Irrelevant: r.isFlaggedIrrelevant ? "YES" : "NO",
    Flag_Reason: r.irrelevantReason || "N/A",
    Evidence_Dataset_Type: r.isDemo ? "DEMO_DATA" : (r.provenanceStatus === "VERIFIED_PUBLIC" ? "VERIFIED_PUBLIC_SOURCE" : "RECONSTRUCTED_RESEARCH_EXAMPLE"),
    Original_Text: r.originalText,
  }));

  return Papa.unparse(data);
}

/**
 * Formats and generates an RFC-4180 compliant CSV string for AI Classifications & Evidence Log.
 */
export function generateClassificationEvidenceCsv(records: FeedbackRecordDto[]): string {
  const data = records
    .filter((r) => r.classification)
    .map((r) => {
      const c = r.classification!;
      return {
        Record_ID: r.id,
        Source_Type: r.sourceType,
        Source_URL: r.sourceUrl || "N/A",
        Collection_Method: r.collectionMethod || "MANUAL_ENTRY",
        Publication_Date: r.publicationDate || "Unstated",
        Collection_Date: r.collectionDate,
        Taxonomy_Category: r.provenanceStatus,
        Verification_Status: r.verificationStatus || (r.isUnverified ? "UNVERIFIED" : "VERIFIED"),
        Verification_Method: r.verificationMethod || (r.isUnverified ? "UNVERIFIED" : "RECORD_METADATA"),
        Verification_Reason: r.verificationReason || "N/A",
        Concordance_Outcome: r.concordanceOutcome || "NOT_EVALUATED",
        Concordance_Notes: r.concordanceNotes || "N/A",
        Is_Excluded_From_Analysis: r.isExcludedFromAnalysis ? "YES" : "NO",
        Exclusion_Reason: r.exclusionReason || "N/A",
        Evidence_Dataset_Type: r.isDemo ? "DEMO_DATA" : (r.provenanceStatus === "VERIFIED_PUBLIC" ? "VERIFIED_PUBLIC_SOURCE" : "RECONSTRUCTED_RESEARCH_EXAMPLE"),
        Original_Customer_Text: r.originalText,
        SIP_Lifecycle_Stage: c.lifecycleStage,
        Continuation_Outcome: c.continuationOutcome,
        Concerns_Identified: (c.concerns || []).join(" | "),
        Triggers_Identified: (c.triggers || []).join(" | "),
        Behaviors_Reported: (c.behaviors || []).join(" | "),
        Workarounds_Used: (c.workarounds || []).join(" | "),
        Potential_Unmet_Needs: (c.unmetNeeds || []).join(" | "),
        Investor_Motivations: (c.investorMotivations || []).join(" | "),
        Expectations: (c.expectations || []).join(" | "),
        Explicit_Attributes: JSON.stringify(c.explicitlyStatedAttributes || {}),
        Verbatim_Evidence_Quotes: (c.verbatimEvidenceSpans || [])
          .map((s) => `[${s.tag}]: "${s.quote}"`)
          .join(" ; "),
        Counter_Evidence_Notes: c.counterEvidenceNotes || "No counter-evidence observed in this record",
        Confidence_Score: c.confidenceScore,
        Uncertainty_Flag: c.uncertaintyFlag || "NONE",
        Human_Review_Status: c.reviewStatus,
        Model_Version: `${c.modelName} (${c.promptVersion})`,
        AI_Reasoning: c.aiReasoning || "N/A",
        Methodological_Limitations:
          "Zero demographic inference enforced. Quotes are verbatim substrings. Frequency in sample does not establish market causality.",
      };
    });

  return Papa.unparse(data);
}

/**
 * Formats and generates an RFC-4180 compliant CSV string for Human Corrections audit log.
 */
export function generateCorrectionsCsv(corrections: HumanCorrectionDto[]): string {
  const data = corrections.map((c) => ({
    Correction_ID: c.id,
    Classification_ID: c.classificationId,
    Field_Modified: c.fieldName,
    Original_AI_Value: c.originalAiValue,
    Human_Corrected_Value: c.correctedValue,
    Correction_Rationale: c.correctionRationale,
    Reviewer: c.correctedBy,
    Is_Test_Fixture: c.isTestFixture ? "YES" : "NO",
    Timestamp: c.createdAt,
  }));

  return Papa.unparse(data);
}

/**
 * Formats and generates an RFC-4180 compliant CSV string for Golden Set benchmark runs.
 */
export function generateEvaluationRunsCsv(runs: any[]): string {
  const data = runs.map((run) => ({
    Run_ID: run.id,
    Timestamp: run.createdAt,
    Model_Evaluated: run.modelName,
    Prompt_Version: run.promptVersion,
    Sample_Size: run.totalRecords,
    Overall_Accuracy: (run.accuracy * 100).toFixed(1) + "%",
    Macro_F1: run.macroF1.toFixed(3),
    Cohens_Kappa: run.cohensKappa.toFixed(3),
    Evaluation_Notes: run.limitationsNotes || "N/A",
  }));

  return Papa.unparse(data);
}
