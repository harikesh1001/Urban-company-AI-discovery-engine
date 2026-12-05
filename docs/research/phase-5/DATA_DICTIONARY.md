# Data Dictionary — Phase 5 (19-Model PostgreSQL Core)

- **`Source`:** Platform registry (`APP_STORE`, `REDDIT`, `GOOGLE_PLAY`, `CONSUMER_FORUM`, `DISCOVERY_INTERVIEW`, `SYNTHETIC_HARNESS`).
- **`SourceCollectionRun`:** Batch run metadata (`runStatus`, `recordsAttempted`, `recordsAccepted`, `recordsRejected`, `analyticalDuplicateCount`, `newOccurrenceCount`).
- **`SourceRecord`:** Deduplicated (`contentHash`) sanitized text (`sanitizedContent`), `rawContentSha256`, `domainScope`, `provenanceTier`, `researcherVerificationStatus`, `isExcludedFromAnalysis`, `exclusionReason`.
- **`SourceOccurrence`:** Exact source instance (`sourceUrl`, `externalRecordId`, `authorPseudonym`, `publishedAt`, `collectedAt`, `verificationMethod`).
- **`AIClassification` & `EvidenceSpan`:** Versioned (`uc-taxonomy-v1.0.0`) Gemini 3.5 Flash Lite or `DETERMINISTIC_FALLBACK` labels + exact character-offset `[startOffset, endOffset]` quotes.
- **`GoldenSetRecord`, `EvaluationRun`, `EvaluationResult`:** Blind human ground-truth labels and evaluation metrics.
- **`AIInteractionLog`:** Immutable prompt/response/latency/model audit trail.
