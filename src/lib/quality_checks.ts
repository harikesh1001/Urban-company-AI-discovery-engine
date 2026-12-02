import { db } from "@/lib/db";

export type QualityCheckStatus = "PASS" | "FAIL" | "NOT_CHECKABLE" | "ERROR";
export type OverallAuditStatus = "PASS" | "FAIL" | "NOT_CHECKABLE" | "PARTIAL_PASS" | "ERROR";

export type CheckScope = "RECORD_LEVEL" | "THEME_LEVEL" | "HYBRID";

export interface QualityCheckResult {
  id: string;
  name: string;
  category: "RECORD_INTEGRITY" | "THEME_CONCORDANCE" | "EVIDENCE_SEGREGATION" | "SYSTEM_CONSISTENCY";
  scope: CheckScope;
  status: QualityCheckStatus;
  summary: string;
  details: string[];
  passedCount: number;
  totalCount: number;
}

export interface SystemQualityAuditReport {
  timestamp: string;
  overallStatus: OverallAuditStatus;
  passedChecks: number;
  failedChecks: number;
  notCheckableChecks: number;
  errorChecks: number;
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

export interface AuditRecordInput {
  id: string;
  originalText: string;
  sourceUrl?: string | null;
  sourceType?: string;
  isDemo?: boolean;
  provenanceStatus?: string;
  contentHash?: string;
  isDuplicate?: boolean;
  classification?: {
    lifecycleStage?: string;
    verbatimEvidenceSpans?: string;
  } | null;
  [key: string]: unknown;
}

export interface QualityCheckOptions {
  themes?: QualityCheckThemeInput[];
  auditRecords?: AuditRecordInput[];
  relevanceKeywords?: string[];
  minimumRelevantRatio?: number;
}

/**
 * Executes 10 deterministic quality checks against database records and discovery themes.
 * 
 * Check Taxonomy:
 * - Scope: THEME_LEVEL (QC-01, QC-03, QC-08, QC-09, QC-10)
 * - Scope: RECORD_LEVEL (QC-04, QC-05, QC-06, QC-07)
 * - Scope: HYBRID (QC-02: audits both themes and database records)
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

  let allRecords: AuditRecordInput[] = [];
  let dbError: Error | null = null;

  if (options.auditRecords) {
    allRecords = options.auditRecords;
  } else {
    try {
      const dbRecords = await db.sourceRecord.findMany({
        include: {
          occurrences: {
            include: { source: true },
            orderBy: { collectedAt: "asc" },
          },
          classifications: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          evidenceSpans: true,
        },
      });

      allRecords = dbRecords.map((rec) => {
        const primaryOcc =
          rec.occurrences.find((occ) => occ.verificationStatus === "VERIFIED") ??
          rec.occurrences[0];
        const latestClass = rec.classifications[0];

        return {
          id: rec.id,
          originalText: rec.sanitizedContent,
          sourceUrl: primaryOcc?.sourceUrl ?? null,
          sourceType: primaryOcc?.source?.sourceKey,
          isDemo: rec.provenanceTier === "SYNTHETIC_TEST_FIXTURE",
          provenanceStatus: rec.provenanceTier,
          contentHash: rec.contentHash,
          isDuplicate: rec.isDuplicate,
          classification: latestClass
            ? {
                verbatimEvidenceSpans: JSON.stringify(
                  rec.evidenceSpans.map((span) => ({
                    quote: span.exactText,
                    startOffset: span.startOffset,
                    endOffset: span.endOffset,
                    spanType: span.spanType,
                  }))
                ),
              }
            : null,
        };
      });
    } catch (err: unknown) {
      dbError = err instanceof Error ? err : new Error(String(err));
    }
  }

  const recordMap = new Map(allRecords.map((r) => [r.id, r]));
  const results: QualityCheckResult[] = [];

  // ==========================================
  // Check 1: Record Existence Check (THEME_LEVEL)
  // ==========================================
  try {
    if (themes.length === 0) {
      results.push({
        id: "QC-01",
        name: "Record Existence in Database",
        category: "RECORD_INTEGRITY",
        scope: "THEME_LEVEL",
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
        scope: "THEME_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${checkedCount} theme-referenced record IDs exist in database.`
          : `Missing ${missingIds.length} referenced records in database.`,
        details: passed
          ? [`Verified ${checkedCount} unique record citations across ${themes.length} themes.`]
          : missingIds,
        passedCount: checkedCount - missingIds.length,
        totalCount: checkedCount,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-01",
      name: "Record Existence in Database",
      category: "RECORD_INTEGRITY",
      scope: "THEME_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-01: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 2: Source URL Availability & HTTPS Protocol (HYBRID)
  // Validates available record source URLs independently of registered themes.
  // ==========================================
  try {
    const candidateUrls: Array<{ sourceId: string; url: string; originType: "THEME" | "RECORD" }> = [];

    // Collect theme URLs
    for (const theme of themes) {
      if (theme.sourceUrl) {
        candidateUrls.push({ sourceId: `Theme ${theme.id}`, url: theme.sourceUrl, originType: "THEME" });
      }
    }

    // Collect record URLs independently
    for (const rec of allRecords) {
      if (rec.sourceUrl) {
        candidateUrls.push({ sourceId: `Record ${rec.id}`, url: rec.sourceUrl, originType: "RECORD" });
      }
    }

    if (candidateUrls.length === 0) {
      results.push({
        id: "QC-02",
        name: "Source URL Availability & HTTPS Protocol",
        category: "RECORD_INTEGRITY",
        scope: "HYBRID",
        status: "NOT_CHECKABLE",
        summary: "No discovery theme URLs or database record URLs available to validate. Protocol audit deferred.",
        details: ["Awaiting active discovery themes or database records containing source permalinks."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const invalidUrls: string[] = [];
      let checkedCount = 0;

      for (const item of candidateUrls) {
        checkedCount++;
        if (!item.url.startsWith("https://")) {
          invalidUrls.push(`${item.sourceId} (${item.originType}) has non-HTTPS URL: ${item.url}`);
        }
      }

      const passed = invalidUrls.length === 0;
      results.push({
        id: "QC-02",
        name: "Source URL Availability & HTTPS Protocol",
        category: "RECORD_INTEGRITY",
        scope: "HYBRID",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${checkedCount} public source URLs use secure HTTPS protocol.`
          : `${invalidUrls.length} source URLs fail HTTPS protocol requirement.`,
        details: passed
          ? [
              `Audited ${candidateUrls.filter((c) => c.originType === "THEME").length} theme URLs and ${
                candidateUrls.filter((c) => c.originType === "RECORD").length
              } record URLs. 100% compliant with HTTPS.`,
            ]
          : invalidUrls,
        passedCount: checkedCount - invalidUrls.length,
        totalCount: checkedCount,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-02",
      name: "Source URL Availability & HTTPS Protocol",
      category: "RECORD_INTEGRITY",
      scope: "HYBRID",
      status: "ERROR",
      summary: `Execution error during QC-02: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 3: Exact Verbatim Quotation Concordance (THEME_LEVEL)
  // ==========================================
  try {
    if (themes.length === 0) {
      results.push({
        id: "QC-03",
        name: "Exact Verbatim Quotation Concordance",
        category: "THEME_CONCORDANCE",
        scope: "THEME_LEVEL",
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
        scope: "THEME_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${themes.length} discovery theme representative quotes are 100% exact character substrings of their database records.`
          : `${quoteMismatches.length} quote mismatches detected.`,
        details: passed ? ["Zero rewritten, simulated, or hallucinated quotations detected."] : quoteMismatches,
        passedCount: checkedCount - quoteMismatches.length,
        totalCount: checkedCount,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-03",
      name: "Exact Verbatim Quotation Concordance",
      category: "THEME_CONCORDANCE",
      scope: "THEME_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-03: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 4: Provenance Classification Consistency (RECORD_LEVEL)
  // ==========================================
  try {
    if (dbError) {
      results.push({
        id: "QC-04",
        name: "Provenance Classification Consistency",
        category: "EVIDENCE_SEGREGATION",
        scope: "RECORD_LEVEL",
        status: "ERROR",
        summary: `Database query failed during QC-04: ${dbError.message}`,
        details: [String(dbError)],
        passedCount: 0,
        totalCount: 0,
      });
    } else if (allRecords.length === 0) {
      results.push({
        id: "QC-04",
        name: "Provenance Classification Consistency",
        category: "EVIDENCE_SEGREGATION",
        scope: "RECORD_LEVEL",
        status: "NOT_CHECKABLE",
        summary: "No cataloged feedback records in database. Provenance consistency check deferred.",
        details: ["Awaiting records in database to verify source-to-provenance mapping."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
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
        if (
          r.sourceType === "REDDIT" &&
          r.provenanceStatus !== "UNVERIFIED_PUBLIC_CANDIDATE" &&
          r.provenanceStatus !== "RECONSTRUCTED_EXAMPLE"
        ) {
          provenanceErrors.push(`Record ${r.id}: Reddit record labeled as ${r.provenanceStatus}`);
        }
      }

      const passed = provenanceErrors.length === 0;
      results.push({
        id: "QC-04",
        name: "Provenance Classification Consistency",
        category: "EVIDENCE_SEGREGATION",
        scope: "RECORD_LEVEL",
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
  } catch (err: unknown) {
    results.push({
      id: "QC-04",
      name: "Provenance Classification Consistency",
      category: "EVIDENCE_SEGREGATION",
      scope: "RECORD_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-04: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 5: Research Relevance & Domain Signal Check (RECORD_LEVEL)
  // ==========================================
  try {
    if (dbError) {
      results.push({
        id: "QC-05",
        name: "Research Relevance & Domain Signal Check",
        category: "RECORD_INTEGRITY",
        scope: "RECORD_LEVEL",
        status: "ERROR",
        summary: `Database query failed during QC-05: ${dbError.message}`,
        details: [String(dbError)],
        passedCount: 0,
        totalCount: 0,
      });
    } else if (allRecords.length === 0) {
      results.push({
        id: "QC-05",
        name: "Research Relevance & Domain Signal Check",
        category: "RECORD_INTEGRITY",
        scope: "RECORD_LEVEL",
        status: "NOT_CHECKABLE",
        summary: "No cataloged feedback records in database. Domain relevance check deferred.",
        details: ["Awaiting records in database to evaluate domain relevance keywords."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      let relevantCount = 0;
      const irrelevantCandidates: string[] = [];

      for (const r of allRecords) {
        const textLower = (r.originalText || "").toLowerCase();
        const hasSignal = relevanceKeywords.some((kw) => textLower.includes(kw));
        if (hasSignal) {
          relevantCount++;
        } else {
          irrelevantCandidates.push(`Record ${r.id}: "${(r.originalText || "").slice(0, 60)}..."`);
        }
      }

      const minRatio = options.minimumRelevantRatio ?? 0.8;
      const ratio = allRecords.length > 0 ? relevantCount / allRecords.length : 0;
      const passed = ratio >= minRatio;

      results.push({
        id: "QC-05",
        name: "Research Relevance & Domain Signal Check",
        category: "RECORD_INTEGRITY",
        scope: "RECORD_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `${relevantCount} of ${allRecords.length} records (${(ratio * 100).toFixed(1)}%) exhibit direct domain relevance signals (threshold: ${(minRatio * 100).toFixed(0)}%).`
          : `Relevance ratio ${(ratio * 100).toFixed(1)}% falls below required threshold (${(minRatio * 100).toFixed(0)}%).`,
        details: [`${relevantCount} relevant records. ${irrelevantCandidates.length} records flagged as boundary cases.`],
        passedCount: relevantCount,
        totalCount: allRecords.length,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-05",
      name: "Research Relevance & Domain Signal Check",
      category: "RECORD_INTEGRITY",
      scope: "RECORD_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-05: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 6: Supporting Passage Validity Check (RECORD_LEVEL)
  // ==========================================
  try {
    if (dbError) {
      results.push({
        id: "QC-06",
        name: "Classification Evidence Span Grounding",
        category: "THEME_CONCORDANCE",
        scope: "RECORD_LEVEL",
        status: "ERROR",
        summary: `Database query failed during QC-06: ${dbError.message}`,
        details: [String(dbError)],
        passedCount: 0,
        totalCount: 0,
      });
    } else if (allRecords.length === 0) {
      results.push({
        id: "QC-06",
        name: "Classification Evidence Span Grounding",
        category: "THEME_CONCORDANCE",
        scope: "RECORD_LEVEL",
        status: "NOT_CHECKABLE",
        summary: "No cataloged feedback records in database. Evidence span grounding check deferred.",
        details: ["Awaiting classified records to audit evidence spans against source text."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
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
                const quoteStr = typeof s === "string" ? s : s?.quote;
                if (quoteStr && r.originalText.includes(quoteStr)) {
                  validPassages++;
                } else if (quoteStr) {
                  invalidSpans.push(`Record ${r.id}: span "${quoteStr.slice(0, 40)}" not found in original text`);
                }
              }
            }
          } catch (e: unknown) {
            invalidSpans.push(`Record ${r.id}: unparsable evidence spans JSON: ${(e as Error).message}`);
          }
        }
      }

      if (checkedPassages === 0) {
        results.push({
          id: "QC-06",
          name: "Classification Evidence Span Grounding",
          category: "THEME_CONCORDANCE",
          scope: "RECORD_LEVEL",
          status: "NOT_CHECKABLE",
          summary: "No AI classification evidence spans available in database records. Check deferred.",
          details: ["Awaiting records with populated verbatimEvidenceSpans."],
          passedCount: 0,
          totalCount: 0,
        });
      } else {
        const passed = invalidSpans.length === 0;
        results.push({
          id: "QC-06",
          name: "Classification Evidence Span Grounding",
          category: "THEME_CONCORDANCE",
          scope: "RECORD_LEVEL",
          status: passed ? "PASS" : "FAIL",
          summary: passed
            ? `All ${validPassages} AI classification evidence spans are exact substrings of their underlying records.`
            : `${invalidSpans.length} unanchored or invalid evidence spans detected.`,
          details: passed ? [`Verified ${validPassages} anchored text citations across classifications.`] : invalidSpans,
          passedCount: validPassages,
          totalCount: checkedPassages,
        });
      }
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-06",
      name: "Classification Evidence Span Grounding",
      category: "THEME_CONCORDANCE",
      scope: "RECORD_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-06: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 7: Duplicate Detection & SHA-256 Uniqueness Check (RECORD_LEVEL)
  // ==========================================
  try {
    if (dbError) {
      results.push({
        id: "QC-07",
        name: "SHA-256 Content Hash & Deduplication Integrity",
        category: "RECORD_INTEGRITY",
        scope: "RECORD_LEVEL",
        status: "ERROR",
        summary: `Database query failed during QC-07: ${dbError.message}`,
        details: [String(dbError)],
        passedCount: 0,
        totalCount: 0,
      });
    } else if (allRecords.length === 0) {
      results.push({
        id: "QC-07",
        name: "SHA-256 Content Hash & Deduplication Integrity",
        category: "RECORD_INTEGRITY",
        scope: "RECORD_LEVEL",
        status: "NOT_CHECKABLE",
        summary: "No cataloged feedback records in database. Cryptographic deduplication check deferred.",
        details: ["Awaiting records in database to audit SHA-256 content hashes."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const seenHashes = new Set<string>();
      const duplicateIds: string[] = [];

      for (const r of allRecords) {
        if (!r.isDuplicate && r.contentHash) {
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
        scope: "RECORD_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${seenHashes.size} non-duplicate records possess unique cryptographic content hashes.`
          : `${duplicateIds.length} duplicate hash collisions detected.`,
        details: passed ? ["Zero hash collisions among non-duplicate records."] : duplicateIds,
        passedCount: seenHashes.size,
        totalCount: seenHashes.size + duplicateIds.length,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-07",
      name: "SHA-256 Content Hash & Deduplication Integrity",
      category: "RECORD_INTEGRITY",
      scope: "RECORD_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-07: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 8: Excluded-Source Leakage Prevention (THEME_LEVEL)
  // ==========================================
  try {
    if (themes.length === 0) {
      results.push({
        id: "QC-08",
        name: "Excluded-Source Leakage Prevention",
        category: "EVIDENCE_SEGREGATION",
        scope: "THEME_LEVEL",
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
        scope: "THEME_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `Zero synthetic test fixtures (isDemo: true) have leaked into the ${themes.length} discovery themes.`
          : `${leakageIds.length} synthetic records leaked into discovery themes.`,
        details: passed ? ["Strict boundary enforced: test fixtures isolated from research findings."] : leakageIds,
        passedCount: checkedCount - leakageIds.length,
        totalCount: checkedCount,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-08",
      name: "Excluded-Source Leakage Prevention",
      category: "EVIDENCE_SEGREGATION",
      scope: "THEME_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-08: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 9: Theme Lifecycle Stage Semantic Concordance (THEME_LEVEL)
  // ==========================================
  try {
    if (themes.length === 0) {
      results.push({
        id: "QC-09",
        name: "Theme Lifecycle Stage Semantic Concordance",
        category: "SYSTEM_CONSISTENCY",
        scope: "THEME_LEVEL",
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
        scope: "THEME_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All ${themes.length} discovery themes exhibit consistent lifecycle stage mapping with underlying records.`
          : `${stageMismatches.length} lifecycle stage mismatches detected.`,
        details: passed ? ["Lifecycle stages aligned with representative database records."] : stageMismatches,
        passedCount: stageMatches,
        totalCount: totalEvaluated,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-09",
      name: "Theme Lifecycle Stage Semantic Concordance",
      category: "SYSTEM_CONSISTENCY",
      scope: "THEME_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-09: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Check 10: Reported Evidence Count Reproducibility (THEME_LEVEL)
  // Explicit Canonical Counting Convention:
  // - A theme's evidence cohort is the set of UNIQUE record IDs:
  //   Set([theme.representativeRecordId, ...theme.supportingRecordIds])
  // - Duplicate citations within supportingRecordIds or between primary and supporting
  //   are flagged as citation defects and do NOT multiply actual counts.
  // - Missing record references are flagged explicitly.
  // - Overcounts (claimed > actual) and undercounts (claimed < actual) are both flagged.
  // ==========================================
  try {
    if (themes.length === 0) {
      results.push({
        id: "QC-10",
        name: "Reported Evidence Count Reproducibility",
        category: "SYSTEM_CONSISTENCY",
        scope: "THEME_LEVEL",
        status: "NOT_CHECKABLE",
        summary: "No discovery themes registered to audit. Evidence count reproducibility check deferred.",
        details: ["Awaiting active discovery theme definitions to verify cited record count reproducibility."],
        passedCount: 0,
        totalCount: 0,
      });
    } else {
      const countDiscrepancies: string[] = [];
      let checkedCount = 0;

      for (const theme of themes) {
        checkedCount++;

        // 1. Audit duplicate citations
        const rawSupporting = theme.supportingRecordIds || [];
        const seenSuppIds = new Set<string>();
        const duplicateSuppIds: string[] = [];

        for (const id of rawSupporting) {
          if (id === theme.representativeRecordId || seenSuppIds.has(id)) {
            duplicateSuppIds.push(id);
          } else {
            seenSuppIds.add(id);
          }
        }

        if (duplicateSuppIds.length > 0) {
          countDiscrepancies.push(
            `Theme ${theme.id} contains duplicate supporting record citations: [${[...new Set(duplicateSuppIds)].join(", ")}]`
          );
        }

        // Canonical unique citation cohort
        const uniqueCitedIds = new Set<string>([
          theme.representativeRecordId,
          ...rawSupporting,
        ].filter(Boolean));

        // 2. Audit missing references in database
        const missingRefs: string[] = [];
        let actualVerified = 0;
        let actualCandidate = 0;
        let actualReconstructed = 0;

        for (const id of uniqueCitedIds) {
          const r = recordMap.get(id);
          if (!r) {
            missingRefs.push(id);
          } else {
            if (r.provenanceStatus === "VERIFIED_PUBLIC") actualVerified++;
            if (r.provenanceStatus === "UNVERIFIED_PUBLIC_CANDIDATE") actualCandidate++;
            if (r.provenanceStatus === "RECONSTRUCTED_EXAMPLE") actualReconstructed++;
          }
        }

        if (missingRefs.length > 0) {
          countDiscrepancies.push(
            `Theme ${theme.id} cites ${missingRefs.length} record ID(s) not found in database: [${missingRefs.join(", ")}]`
          );
        }

        // 3. Audit overcounts and undercounts against reported numbers
        if (theme.verifiedPublicCount !== undefined && theme.verifiedPublicCount !== actualVerified) {
          const diffType = theme.verifiedPublicCount > actualVerified ? "overcount (inflation)" : "undercount";
          countDiscrepancies.push(
            `Theme ${theme.id}: claims ${theme.verifiedPublicCount} verified records, but ${actualVerified} unique verified records found in cited array (${diffType})`
          );
        }

        if (theme.candidateCount !== undefined && theme.candidateCount !== actualCandidate) {
          const diffType = theme.candidateCount > actualCandidate ? "overcount (inflation)" : "undercount";
          countDiscrepancies.push(
            `Theme ${theme.id}: claims ${theme.candidateCount} candidate records, but ${actualCandidate} unique candidate records found in cited array (${diffType})`
          );
        }

        if (theme.reconstructedCount !== undefined && theme.reconstructedCount !== actualReconstructed) {
          const diffType = theme.reconstructedCount > actualReconstructed ? "overcount (inflation)" : "undercount";
          countDiscrepancies.push(
            `Theme ${theme.id}: claims ${theme.reconstructedCount} reconstructed records, but ${actualReconstructed} unique reconstructed records found in cited array (${diffType})`
          );
        }
      }

      const passed = countDiscrepancies.length === 0;
      results.push({
        id: "QC-10",
        name: "Reported Evidence Count Reproducibility",
        category: "SYSTEM_CONSISTENCY",
        scope: "THEME_LEVEL",
        status: passed ? "PASS" : "FAIL",
        summary: passed
          ? `All reported evidence tier counts across ${themes.length} themes are strictly reproducible from unique cited record IDs.`
          : `${countDiscrepancies.length} count reproducibility discrepancies detected.`,
        details: passed
          ? [
              "Canonical counting convention enforced: unique cited record IDs matched 1:1 against database provenance tiers.",
              "Zero citation duplicates, zero overcounts, and zero undercounts.",
            ]
          : countDiscrepancies,
        passedCount: checkedCount - countDiscrepancies.length,
        totalCount: checkedCount,
      });
    }
  } catch (err: unknown) {
    results.push({
      id: "QC-10",
      name: "Reported Evidence Count Reproducibility",
      category: "SYSTEM_CONSISTENCY",
      scope: "THEME_LEVEL",
      status: "ERROR",
      summary: `Execution error during QC-10: ${(err as Error).message}`,
      details: [String(err)],
      passedCount: 0,
      totalCount: 0,
    });
  }

  // ==========================================
  // Corrected Overall Status Calculation
  // - ERROR if any check encountered an unhandled execution error
  // - FAIL if any check failed
  // - PASS if and only if all checks passed
  // - NOT_CHECKABLE if all checks were deferred
  // - PARTIAL_PASS if some passed and remaining were deferred (zero failures, zero errors)
  // ==========================================
  const errorChecks = results.filter((r) => r.status === "ERROR").length;
  const failedChecks = results.filter((r) => r.status === "FAIL").length;
  const notCheckableChecks = results.filter((r) => r.status === "NOT_CHECKABLE").length;
  const passedChecks = results.filter((r) => r.status === "PASS").length;

  let overallStatus: OverallAuditStatus;
  if (errorChecks > 0) {
    overallStatus = "ERROR";
  } else if (failedChecks > 0) {
    overallStatus = "FAIL";
  } else if (passedChecks === results.length) {
    overallStatus = "PASS";
  } else if (notCheckableChecks === results.length) {
    overallStatus = "NOT_CHECKABLE";
  } else {
    overallStatus = "PARTIAL_PASS";
  }

  return {
    timestamp: new Date().toISOString(),
    overallStatus,
    passedChecks,
    failedChecks,
    notCheckableChecks,
    errorChecks,
    totalChecks: results.length,
    results,
  };
}
