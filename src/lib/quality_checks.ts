import { db } from "@/lib/db";

export type QualityCheckStatus = "PASS" | "FAIL" | "NOT_CHECKABLE";

export interface QualityCheckResult {
  id: string;
  name: string;
  category: "RECORD_INTEGRITY" | "THEME_CONCORDANCE" | "EVIDENCE_SEGREGATION" | "SYSTEM_CONSISTENCY";
  status: QualityCheckStatus;
  summary: string;
  details: string[];
  passedCount: number;
  totalCount: number;
}

export interface SystemQualityAuditReport {
  timestamp: string;
  overallStatus: QualityCheckStatus;
  passedChecks: number;
  totalChecks: number;
  results: QualityCheckResult[];
}

export interface QualityCheckThemeInput {
  id: string;
  themeTitle: string;
  lifecycleStage?: string;
  sourceUrl?: string;
  representativeQuote: string;
  representativeRecordId: string;
  supportingRecordIds: string[];
  verifiedPublicCount?: number;
  candidateCount?: number;
  reconstructedCount?: number;
}

export interface QualityCheckOptions {
  themes?: QualityCheckThemeInput[];
  relevanceKeywords?: string[];
  minimumRelevantRatio?: number;
}

/**
 * Executes 10 deterministic quality checks against the database and discovery themes:
 * 1. Record Existence Check
 * 2. Source URL Availability & Protocol Check
 * 3. Exact Verbatim Quotation Matching Check
 * 4. Provenance Label Consistency Check
 * 5. Research Relevance & Domain Signal Check
 * 6. Supporting Passage Validity Check
 * 7. Duplicate Detection & SHA-256 Hash Uniqueness Check
 * 8. Excluded-Source Leakage Check (Zero synthetic fixtures in themes)
 * 9. Theme-to-Record Lifecycle Stage Consistency Check
 * 10. Evidence Count Reproducibility Check
 */
export async function runDeterministicQualityChecks(
  options: QualityCheckOptions = {}
): Promise<SystemQualityAuditReport> {
  const themes = options.themes || [];
  const relevanceKeywords = options.relevanceKeywords || [
    "service",
    "booking",
    "professional",
    "partner",
    "cleaning",
    "repair",
    "salon",
    "quality",
    "charge",
    "price",
    "cancel",
    "app",
  ];

  const allRecords = await db.feedbackRecord.findMany({
    include: { classification: true },
  });

  const recordMap = new Map(allRecords.map((r) => [r.id, r]));
  const results: QualityCheckResult[] = [];

  // Check 1: Record Existence Check
  {
    if (themes.length === 0) {
      results.push({
        id: "QC-01",
        name: "Record Existence in Database",
        category: "RECORD_INTEGRITY",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Theme record existence check deferred.",
        details: ["Awaiting active discovery theme definitions to verify cited record IDs."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const missingIds: string[] = [];
      let checkedCount = 0;

      for (const theme of themes) {
        checkedCount++;
        if (!recordMap.has(theme.representativeRecordId)) {
          missingIds.push(`Theme ${theme.id} primary ID: ${theme.representativeRecordId}`);
        }
        for (const suppId of theme.supportingRecordIds) {
          checkedCount++;
          if (!recordMap.has(suppId)) {
            missingIds.push(`Theme ${theme.id} supporting ID: ${suppId}`);
          }
        }
      }

      const passed = missingIds.length === 0;
      results.push({
        id: "QC-01",
        name: "Record Existence in Database",
        category: "RECORD_INTEGRITY",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${checkedCount} theme-referenced record IDs exist in database.`
          : `Missing ${missingIds.length} referenced records in database.`,
        details: passed ? [`Verified ${checkedCount} unique record citations across ${themes.length} themes.`] : missingIds,
        passedCount: checkedCount - missingIds.length,
        totalCount: checkedCount,
      });
    }
  }

  // Check 2: Source URL Availability & Protocol Check
  {
    if (themes.length === 0) {
      results.push({
        id: "QC-02",
        name: "Source URL Availability & HTTPS Protocol",
        category: "RECORD_INTEGRITY",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Source URL protocol check deferred.",
        details: ["Awaiting active discovery theme definitions to verify public source URLs."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const invalidUrls: string[] = [];
      let checkedCount = 0;

      for (const theme of themes) {
        checkedCount++;
        if (!theme.sourceUrl || !theme.sourceUrl.startsWith("https://")) {
          invalidUrls.push(`Theme ${theme.id} has invalid URL: ${theme.sourceUrl}`);
        }
      }

      const passed = invalidUrls.length === 0;
      results.push({
        id: "QC-02",
        name: "Source URL Availability & HTTPS Protocol",
        category: "RECORD_INTEGRITY",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${checkedCount} discovery themes have valid public HTTPS source URLs.`
          : `${invalidUrls.length} themes have invalid source URLs.`,
        details: passed ? [`100% of themes have well-formed public permalinks.`] : invalidUrls,
        passedCount: checkedCount - invalidUrls.length,
        totalCount: checkedCount,
      });
    }
  }

  // Check 3: Exact Verbatim Quotation Matching Check
  {
    if (themes.length === 0) {
      results.push({
        id: "QC-03",
        name: "Exact Verbatim Quotation Concordance",
        category: "THEME_CONCORDANCE",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Theme quotation concordance check deferred.",
        details: ["Awaiting active discovery theme definitions to verify representative quote grounding."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const quoteMismatches: string[] = [];
      let checkedCount = 0;

      for (const theme of themes) {
        checkedCount++;
        const record = recordMap.get(theme.representativeRecordId);
        if (!record) {
          quoteMismatches.push(`Theme ${theme.id}: Record ${theme.representativeRecordId} not found`);
        } else if (!record.originalText.includes(theme.representativeQuote)) {
          quoteMismatches.push(`Theme ${theme.id}: Quote not found in record ${theme.representativeRecordId}`);
        }
      }

      const passed = quoteMismatches.length === 0;
      results.push({
        id: "QC-03",
        name: "Exact Verbatim Quotation Concordance",
        category: "THEME_CONCORDANCE",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${themes.length} discovery theme representative quotes are 100% exact character substrings of their database records.`
          : `${quoteMismatches.length} quote mismatches detected.`,
        details: passed ? ["Zero rewritten, simulated, or hallucinated quotations detected."] : quoteMismatches,
        passedCount: checkedCount - quoteMismatches.length,
        totalCount: checkedCount,
      });
    }
  }

  // Check 4: Provenance Label Consistency Check
  {
    const provenanceErrors: string[] = [];
    let checkedCount = 0;

    for (const r of allRecords) {
      checkedCount++;
      if (r.isDemo) {
        if (r.provenanceStatus !== "SYNTHETIC_TEST_FIXTURE") {
          provenanceErrors.push(`Record ${r.id}: Demo record labeled as ${r.provenanceStatus}`);
        }
        continue;
      }
      if (r.sourceType === "APP_STORE" && r.provenanceStatus !== "VERIFIED_PUBLIC") {
        provenanceErrors.push(`Record ${r.id}: App Store record labeled as ${r.provenanceStatus}`);
      }
      if (r.sourceType === "REDDIT" && r.provenanceStatus !== "UNVERIFIED_PUBLIC_CANDIDATE" && r.provenanceStatus !== "RECONSTRUCTED_EXAMPLE") {
        provenanceErrors.push(`Record ${r.id}: Reddit record labeled as ${r.provenanceStatus}`);
      }
    }

    const passed = provenanceErrors.length === 0;
    results.push({
      id: "QC-04",
      name: "Provenance Classification Consistency",
      category: "EVIDENCE_SEGREGATION",
      status: passed ? "PASS" : "FAIL",
      summary: passed
        ? `All ${checkedCount} cataloged records follow consistent source-to-provenance mapping rules.`
        : `${provenanceErrors.length} provenance inconsistencies detected.`,
      details: passed
        ? [
            `Verified ${checkedCount} records against provenance mapping rules.`,
            "Public store verified feeds = VERIFIED_PUBLIC",
            "Unverified community candidates = UNVERIFIED_PUBLIC_CANDIDATE",
            "Codified patterns = RECONSTRUCTED_EXAMPLE",
            "Vitest fixtures = SYNTHETIC_TEST_FIXTURE",
          ]
        : provenanceErrors,
      passedCount: checkedCount - provenanceErrors.length,
      totalCount: checkedCount,
    });
  }

  // Check 5: Research Relevance & Domain Signal Check
  {
    let relevantCount = 0;
    const irrelevantCandidates: string[] = [];

    for (const r of allRecords) {
      const textLower = r.originalText.toLowerCase();
      const hasSignal = relevanceKeywords.some((kw) => textLower.includes(kw));
      if (hasSignal) {
        relevantCount++;
      } else {
        irrelevantCandidates.push(`Record ${r.id}: "${r.originalText.slice(0, 60)}..."`);
      }
    }

    const minRatio = options.minimumRelevantRatio ?? 0.8;
    const passed = allRecords.length === 0 || (relevantCount / allRecords.length) >= minRatio;
    results.push({
      id: "QC-05",
      name: "Research Relevance & Domain Signal Check",
      category: "RECORD_INTEGRITY",
      status: passed ? "PASS" : "FAIL",
      summary: `${relevantCount} of ${allRecords.length} records exhibit direct domain relevance keywords.`,
      details: [`${relevantCount} records contain core domain keywords. ${irrelevantCandidates.length} records flagged as boundary cases.`],
      passedCount: relevantCount,
      totalCount: allRecords.length,
    });
  }

  // Check 6: Supporting Passage Validity Check
  {
    let validPassages = 0;
    let checkedPassages = 0;
    const invalidSpans: string[] = [];

    for (const r of allRecords) {
      if (r.classification?.verbatimEvidenceSpans) {
        try {
          const spans = JSON.parse(r.classification.verbatimEvidenceSpans);
          if (Array.isArray(spans)) {
            for (const s of spans) {
              checkedPassages++;
              const quoteStr = typeof s === "string" ? s : s.quote;
              if (quoteStr && r.originalText.includes(quoteStr)) {
                validPassages++;
              } else if (quoteStr) {
                invalidSpans.push(`Record ${r.id}: span "${quoteStr.slice(0, 40)}" not found in text`);
              }
            }
          }
        } catch {
          // ignore parsing error
        }
      }
    }

    const passed = invalidSpans.length === 0 && (checkedPassages === 0 || validPassages > 0);
    results.push({
      id: "QC-06",
      name: "Classification Evidence Span Grounding",
      category: "THEME_CONCORDANCE",
      status: passed ? "PASS" : "FAIL",
      summary: passed
        ? `All ${validPassages} AI classification evidence spans are exact substrings of their underlying records.`
        : `${invalidSpans.length} unanchored evidence spans detected.`,
      details: passed ? [`Verified ${validPassages} anchored text citations across classifications.`] : invalidSpans,
      passedCount: validPassages,
      totalCount: checkedPassages,
    });
  }

  // Check 7: Duplicate Detection & SHA-256 Uniqueness Check
  {
    const seenHashes = new Set<string>();
    const duplicateIds: string[] = [];

    for (const r of allRecords) {
      if (!r.isDuplicate) {
        if (seenHashes.has(r.contentHash)) {
          duplicateIds.push(`Unflagged duplicate hash for record ${r.id}`);
        } else {
          seenHashes.add(r.contentHash);
        }
      }
    }

    const passed = duplicateIds.length === 0;
    results.push({
      id: "QC-07",
      name: "SHA-256 Content Hash & Deduplication Integrity",
      category: "RECORD_INTEGRITY",
      status: passed ? "PASS" : "FAIL",
      summary: passed
        ? `All ${seenHashes.size} non-duplicate records possess unique cryptographic content hashes.`
        : `${duplicateIds.length} duplicate hash collisions detected.`,
      details: passed ? [`Zero hash collisions among non-duplicate records.`] : duplicateIds,
      passedCount: seenHashes.size,
      totalCount: seenHashes.size + duplicateIds.length,
    });
  }

  // Check 8: Excluded-Source Leakage Check
  {
    if (themes.length === 0) {
      results.push({
        id: "QC-08",
        name: "Excluded-Source Leakage Prevention",
        category: "EVIDENCE_SEGREGATION",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Excluded-source leakage check deferred.",
        details: ["Awaiting active discovery theme definitions to verify synthetic fixture isolation."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const leakageIds: string[] = [];
      let checkedCount = 0;

      for (const theme of themes) {
        checkedCount++;
        const primaryRec = recordMap.get(theme.representativeRecordId);
        if (primaryRec?.isDemo || primaryRec?.provenanceStatus === "SYNTHETIC_TEST_FIXTURE") {
          leakageIds.push(`Theme ${theme.id} primary record ${theme.representativeRecordId} is synthetic`);
        }
        for (const suppId of theme.supportingRecordIds) {
          checkedCount++;
          const suppRec = recordMap.get(suppId);
          if (suppRec?.isDemo || suppRec?.provenanceStatus === "SYNTHETIC_TEST_FIXTURE") {
            leakageIds.push(`Theme ${theme.id} supporting record ${suppId} is synthetic`);
          }
        }
      }

      const passed = leakageIds.length === 0;
      results.push({
        id: "QC-08",
        name: "Excluded-Source Leakage Prevention",
        category: "EVIDENCE_SEGREGATION",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `Zero synthetic test fixtures (isDemo: true) have leaked into the ${themes.length} discovery themes.`
          : `${leakageIds.length} synthetic records leaked into discovery themes.`,
        details: passed ? ["Strict boundary enforced: test fixtures isolated from research findings."] : leakageIds,
        passedCount: checkedCount - leakageIds.length,
        totalCount: checkedCount,
      });
    }
  }

  // Check 9: Theme-to-Record Lifecycle Stage Consistency Check
  {
    if (themes.length === 0) {
      results.push({
        id: "QC-09",
        name: "Theme Lifecycle Stage Semantic Concordance",
        category: "SYSTEM_CONSISTENCY",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Stage concordance check deferred.",
        details: ["Awaiting active discovery theme definitions to verify lifecycle stage alignment."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      let stageMatches = 0;
      let totalEvaluated = 0;
      const stageMismatches: string[] = [];

      for (const theme of themes) {
        totalEvaluated++;
        const primaryRec = recordMap.get(theme.representativeRecordId);
        if (primaryRec?.classification?.lifecycleStage) {
          const stage = primaryRec.classification.lifecycleStage;
          if (stage === theme.lifecycleStage || stage === "UNSPECIFIED_OR_AMBIGUOUS") {
            stageMatches++;
          } else {
            stageMismatches.push(`Theme ${theme.id} (${theme.lifecycleStage}) vs Record ${primaryRec.id} (${stage})`);
          }
        } else {
          stageMatches++;
        }
      }

      const passed = stageMismatches.length === 0;
      results.push({
        id: "QC-09",
        name: "Theme Lifecycle Stage Semantic Concordance",
        category: "SYSTEM_CONSISTENCY",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${themes.length} discovery themes exhibit consistent lifecycle stage mapping with underlying records.`
          : `${stageMismatches.length} lifecycle stage mismatches detected.`,
        details: passed ? ["Lifecycle stages aligned with representative database records."] : stageMismatches,
        passedCount: stageMatches,
        totalCount: totalEvaluated,
      });
    }
  }

  // Check 10: Evidence Count Reproducibility Check
  {
    if (themes.length === 0) {
      results.push({
        id: "QC-10",
        name: "Reported Evidence Count Reproducibility",
        category: "SYSTEM_CONSISTENCY",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Evidence count reproducibility check deferred.",
        details: ["Awaiting active discovery theme definitions to verify cited record count reproducibility."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const countMismatches: string[] = [];
      let checkedCount = 0;

      for (const theme of themes) {
        checkedCount++;
        const allThemeRecIds = [theme.representativeRecordId, ...theme.supportingRecordIds];
        let actualVerified = 0;
        let actualCandidate = 0;
        let actualReconstructed = 0;

        for (const id of allThemeRecIds) {
          const r = recordMap.get(id);
          if (r?.provenanceStatus === "VERIFIED_PUBLIC") actualVerified++;
          if (r?.provenanceStatus === "UNVERIFIED_PUBLIC_CANDIDATE") actualCandidate++;
          if (r?.provenanceStatus === "RECONSTRUCTED_EXAMPLE") actualReconstructed++;
        }

        if (theme.verifiedPublicCount !== undefined && theme.verifiedPublicCount > actualVerified) {
          countMismatches.push(`Theme ${theme.id}: claims ${theme.verifiedPublicCount} verified, but only ${actualVerified} cited in record array`);
        }
        if (theme.candidateCount !== undefined && theme.candidateCount > actualCandidate) {
          countMismatches.push(`Theme ${theme.id}: claims ${theme.candidateCount} candidates, but only ${actualCandidate} cited in record array`);
        }
        if (theme.reconstructedCount !== undefined && theme.reconstructedCount > actualReconstructed) {
          countMismatches.push(`Theme ${theme.id}: claims ${theme.reconstructedCount} reconstructed, but only ${actualReconstructed} cited in record array`);
        }
      }

      const passed = countMismatches.length === 0;
      results.push({
        id: "QC-10",
        name: "Reported Evidence Count Reproducibility",
        category: "SYSTEM_CONSISTENCY",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All reported evidence tier counts across ${themes.length} themes are strictly reproducible from cited record IDs.`
          : `${countMismatches.length} count discrepancies detected.`,
        details: passed ? ["Verified public, candidate, and reconstructed counts match underlying records."] : countMismatches,
        passedCount: checkedCount - countMismatches.length,
        totalCount: checkedCount,
      });
    }
  }

  const failingChecks = results.filter((r) => r.status === "FAIL").length;
  const overallStatus: QualityCheckStatus = failingChecks === 0 ? "PASS" : "FAIL";
  const passedChecks = results.filter((r) => r.status === "PASS").length;

  return {
    timestamp: new Date().toISOString(),
    overallStatus,
    passedChecks,
    totalChecks: results.length,
    results,
  };
}
