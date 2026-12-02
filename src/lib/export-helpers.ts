import { SourceRecordDto } from "@/types";

function escapeCsvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

export function generateSourceInventoryCsv(records: SourceRecordDto[]): string {
  const headers = [
    "Record_ID",
    "Occurrence_ID",
    "Platform",
    "Domain_Scope",
    "Provenance_Tier",
    "Verification_Status",
    "Published_At",
    "Collected_At",
    "Source_URL",
    "Sanitized_Text",
  ];

  const rows: string[] = [];
  for (const r of records) {
    const occ = r.occurrences[0];
    rows.push(
      [
        escapeCsvCell(r.id),
        escapeCsvCell(occ?.id),
        escapeCsvCell(occ?.sourceKey),
        escapeCsvCell(r.domainScope),
        escapeCsvCell(r.provenanceTier),
        escapeCsvCell(r.researcherVerificationStatus),
        escapeCsvCell(occ?.publishedAt),
        escapeCsvCell(occ?.collectedAt),
        escapeCsvCell(occ?.sourceUrl),
        escapeCsvCell(r.sanitizedContent),
      ].join(",")
    );
  }

  return [headers.join(","), ...rows].join("\n");
}

export function generateClassificationEvidenceCsv(records: SourceRecordDto[]): string {
  const headers = [
    "Record_ID",
    "Occurrence_ID",
    "Source_URL",
    "Classification_Source",
    "Customer_Relationship",
    "Reported_Repeat_Behavior",
    "Aspect_Tags",
    "Evidence_Spans",
    "Review_Status",
  ];

  const rows = records.map((r) => {
    const occ = r.occurrences[0];
    const c = r.latestClassification;
    return [
      escapeCsvCell(r.id),
      escapeCsvCell(occ?.id),
      escapeCsvCell(occ?.sourceUrl),
      escapeCsvCell(c?.classificationSource),
      escapeCsvCell(c?.customerRelationshipType),
      escapeCsvCell(c?.reportedRepeatBehavior),
      escapeCsvCell(c ? JSON.stringify(c.aspectTags) : "[]"),
      escapeCsvCell(JSON.stringify(r.evidenceSpans.map((s) => s.exactText))),
      escapeCsvCell(c?.reviewStatus),
    ].join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}
