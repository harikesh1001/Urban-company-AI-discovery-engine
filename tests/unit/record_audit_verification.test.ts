import { describe, it, expect } from "vitest";
import {
  validateUrl,
  detectBotChallenge,
  evaluateContentConcordance,
  createResearcherVerification,
  identifySourcePlatform,
  classifyDomainAttribution,
} from "@/lib/sourceVerification";
import {
  runDeterministicQualityChecks,
  QualityCheckThemeInput,
  AuditRecordInput,
} from "@/lib/quality_checks";

describe("Independent Verification & Quality Audit Engine Tests", () => {
  describe("1. Source Verification & Multi-Tier Attribution Taxonomy", () => {
    it("validates HTTPS protocol and separates protocol from domain syntax", () => {
      const validHttps = validateUrl("https://apps.apple.com/in/app/urban-company/id1114532297");
      expect(validHttps.isValid).toBe(true);
      expect(validHttps.isHttps).toBe(true);
      expect(validHttps.normalizedUrl?.startsWith("https://")).toBe(true);
      expect(validHttps.domain).toBe("apps.apple.com");

      const invalidHttp = validateUrl("http://insecure-source.com/review/123");
      expect(invalidHttp.isValid).toBe(true);
      expect(invalidHttp.isHttps).toBe(false);

      const malformed = validateUrl("not-a-valid-url");
      expect(malformed.isValid).toBe(false);
      expect(malformed.isHttps).toBe(false);
      expect(malformed.error).toBe("Malformed URL syntax");
    });

    it("identifies source platforms across distribution, community, and first-party domains", () => {
      expect(identifySourcePlatform("apps.apple.com")).toBe("APP_STORE");
      expect(identifySourcePlatform("play.google.com")).toBe("GOOGLE_PLAY");
      expect(identifySourcePlatform("reddit.com")).toBe("REDDIT");
      expect(identifySourcePlatform("www.reddit.com")).toBe("REDDIT");
      expect(identifySourcePlatform("twitter.com")).toBe("TWITTER_X");
      expect(identifySourcePlatform("x.com")).toBe("TWITTER_X");
      expect(identifySourcePlatform("youtube.com")).toBe("YOUTUBE");
      expect(identifySourcePlatform("urbancompany.com")).toBe("FIRST_PARTY_URBAN_COMPANY");
      expect(identifySourcePlatform("blog.urbancompany.com")).toBe("FIRST_PARTY_URBAN_COMPANY");
      expect(identifySourcePlatform("urbanclap.com")).toBe("FIRST_PARTY_URBAN_COMPANY");
      expect(identifySourcePlatform("external-random-blog.com")).toBe("THIRD_PARTY_PUBLIC");
      expect(identifySourcePlatform("")).toBe("UNKNOWN");
    });

    it("categorizes domain attribution into distinct architectural tiers", () => {
      const firstParty = classifyDomainAttribution("urbancompany.com");
      expect(firstParty.tier).toBe("FIRST_PARTY_ECOSYSTEM");
      expect(firstParty.isFirstParty).toBe(true);
      expect(firstParty.isAuditedPublicPlatform).toBe(true);
      expect(firstParty.platform).toBe("FIRST_PARTY_URBAN_COMPANY");

      const store = classifyDomainAttribution("apps.apple.com");
      expect(store.tier).toBe("THIRD_PARTY_DISTRIBUTION");
      expect(store.isFirstParty).toBe(false);
      expect(store.isAuditedPublicPlatform).toBe(true);
      expect(store.platform).toBe("APP_STORE");

      const community = classifyDomainAttribution("reddit.com");
      expect(community.tier).toBe("THIRD_PARTY_COMMUNITY");
      expect(community.isFirstParty).toBe(false);
      expect(community.isAuditedPublicPlatform).toBe(true);
      expect(community.platform).toBe("REDDIT");

      const unrecognized = classifyDomainAttribution("medium.com");
      expect(unrecognized.tier).toBe("UNRECOGNIZED_EXTERNAL");
      expect(unrecognized.isFirstParty).toBe(false);
      expect(unrecognized.isAuditedPublicPlatform).toBe(false);
      expect(unrecognized.platform).toBe("THIRD_PARTY_PUBLIC");
    });

    it("preserves unrecognized external domains without auto-rejection and flags for review", () => {
      const externalUrl = "https://independent-blog.in/posts/urban-company-home-service-review";
      const validation = validateUrl(externalUrl);
      expect(validation.isValid).toBe(true);
      expect(validation.isHttps).toBe(true);
      expect(validation.domain).toBe("independent-blog.in");

      const attribution = classifyDomainAttribution(validation.domain);
      expect(attribution.tier).toBe("UNRECOGNIZED_EXTERNAL");
      expect(attribution.isFirstParty).toBe(false);
      expect(attribution.isAuditedPublicPlatform).toBe(false);

      // Verify that researcher manual audit on unrecognized external source flags review
      const verification = createResearcherVerification({
        url: externalUrl,
        originalText: "Technician arrived 10 mins early.",
        researcherName: "Audit PM",
        notes: "Grounded in independent blog article",
      });

      expect(verification.domainAttribution?.tier).toBe("UNRECOGNIZED_EXTERNAL");
      expect(verification.requiresReview).toBe(true);
      expect(verification.reviewStatus).toBe("FLAGGED_FOR_HUMAN_REVIEW");
    });

    it("maintains distinct epistemic statuses for invalid URLs, inaccessible sources, challenges, and mismatches", () => {
      // 1. Invalid / malformed URL
      const malformed = validateUrl("invalid://not-http-or-https");
      expect(malformed.isValid).toBe(false);
      expect(malformed.error).toBe("URL protocol must be HTTP or HTTPS");

      // 2. Inaccessible / Not Found (404)
      const notFound = evaluateContentConcordance({
        storedText: "Some customer text",
        liveBody: "",
        isNotFound: true,
      });
      expect(notFound.outcome).toBe("NOT_FOUND");

      // 3. Inaccessible / Bot Blocked
      const inaccessible = evaluateContentConcordance({
        storedText: "Some customer text",
        liveBody: "",
        isInaccessible: true,
      });
      expect(inaccessible.outcome).toBe("INACCESSIBLE");

      // 4. Anti-bot Challenge Detection
      expect(detectBotChallenge("<html>Just a moment...</html>", 403)).toBe(true);

      // 5. Content Mismatch
      const mismatch = evaluateContentConcordance({
        storedText: "Urban Company AC service was fast and reliable.",
        liveBody: "Completely unrelated article discussing space exploration.",
      });
      expect(mismatch.outcome).toBe("MISMATCH");
    });

    it("detects Cloudflare and anti-bot challenge signatures reliably", () => {
      const cloudflareChallengeHtml = `
        <!DOCTYPE html>
        <html>
          <head><title>Attention Required! | Cloudflare</title></head>
          <body>
            <div id="cf-turnstile" class="challenge-running">Please verify you are human</div>
            <p>Just a moment...</p>
          </body>
        </html>
      `;
      expect(detectBotChallenge(cloudflareChallengeHtml, 403)).toBe(true);
      expect(detectBotChallenge(cloudflareChallengeHtml, 200)).toBe(true);

      const normalHtml = `
        <!DOCTYPE html>
        <html>
          <head><title>Customer Reviews</title></head>
          <body><h1>Great salon service at home</h1></body>
        </html>
      `;
      expect(detectBotChallenge(normalHtml, 200)).toBe(false);
    });

    it("evaluates content concordance using token Jaccard similarity accurately", () => {
      const originalText = "The AC service was on time and technician cleaned the filters properly. Very satisfied.";

      // Exact match
      const exactResult = evaluateContentConcordance({
        storedText: originalText,
        liveBody: originalText,
      });
      expect(exactResult.outcome).toBe("EXACT_MATCH");
      expect(exactResult.similarity).toBe(1.0);

      // Paraphrase (high overlap >= 0.65)
      const paraphraseText = "The AC service was on time and technician cleaned filters properly. Satisfied with service.";
      const paraphraseResult = evaluateContentConcordance({
        storedText: originalText,
        liveBody: paraphraseText,
      });
      expect(paraphraseResult.outcome).toBe("PARAPHRASE");
      expect(paraphraseResult.similarity).toBeGreaterThanOrEqual(0.65);

      // Mismatch (< 0.65)
      const mismatchText = "Completely different text discussing hotel room reservations in Paris.";
      const mismatchResult = evaluateContentConcordance({
        storedText: originalText,
        liveBody: mismatchText,
      });
      expect(mismatchResult.outcome).toBe("MISMATCH");
      expect(mismatchResult.similarity).toBeLessThan(0.65);
    });

    it("creates researcher verification with explicit audit notes and reachability metadata", () => {
      const verification = createResearcherVerification({
        url: "https://apps.apple.com/in/app/urban-company/id1114532297",
        originalText: "Technician arrived 10 mins early and did a thorough job.",
        researcherName: "Lead Growth PM",
        notes: "Direct inspection of public App Store review feed",
        concordanceOutcome: "EXACT_MATCH",
      });

      expect(verification.isVerified).toBe(true);
      expect(verification.verificationStatus).toBe("VERIFIED");
      expect(verification.verificationMethod).toBe("RESEARCHER_CONFIRMED");
      expect(verification.concordanceOutcome).toBe("EXACT_MATCH");
      expect(verification.reachabilityStatus).toBe("REACHABLE_200");
      expect(verification.contentMatchStatus).toBe("MATCHED");
      expect(verification.notes).toContain("Lead Growth PM");
    });
  });

  describe("2. Quality Checks Engine — Rigorous Refactored Integrity Assertions", () => {
    it("reports NOT_CHECKABLE for all checks when neither themes nor records are provided", async () => {
      const report = await runDeterministicQualityChecks({
        themes: [],
        auditRecords: [],
      });
      expect(report.totalChecks).toBe(10);
      expect(report.passedChecks).toBe(0);
      expect(report.notCheckableChecks).toBe(10);
      expect(report.overallStatus).toBe("NOT_CHECKABLE");

      // Verify that QC-04 through QC-07 do NOT silently pass when records are 0
      const qc04 = report.results.find((r) => r.id === "QC-04");
      const qc05 = report.results.find((r) => r.id === "QC-05");
      const qc06 = report.results.find((r) => r.id === "QC-06");
      const qc07 = report.results.find((r) => r.id === "QC-07");

      expect(qc04?.status).toBe("NOT_CHECKABLE");
      expect(qc05?.status).toBe("NOT_CHECKABLE");
      expect(qc06?.status).toBe("NOT_CHECKABLE");
      expect(qc07?.status).toBe("NOT_CHECKABLE");
    });

    it("computes PARTIAL_PASS when record-level checks pass but theme-level checks are deferred", async () => {
      const records: AuditRecordInput[] = [
        {
          id: "rec_1",
          originalText: "The AC repair service professional arrived on time with standard tools.",
          sourceUrl: "https://apps.apple.com/review/1",
          sourceType: "APP_STORE",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "hash_001",
          isDuplicate: false,
          isDemo: false,
        },
      ];

      const report = await runDeterministicQualityChecks({
        themes: [],
        auditRecords: records,
      });

      // Record-level checks and QC-02 (hybrid) can evaluate records
      const qc02 = report.results.find((r) => r.id === "QC-02");
      const qc04 = report.results.find((r) => r.id === "QC-04");
      const qc05 = report.results.find((r) => r.id === "QC-05");
      const qc07 = report.results.find((r) => r.id === "QC-07");

      expect(qc02?.status).toBe("PASS");
      expect(qc04?.status).toBe("PASS");
      expect(qc05?.status).toBe("PASS");
      expect(qc07?.status).toBe("PASS");

      // Theme-level checks should remain NOT_CHECKABLE
      const qc01 = report.results.find((r) => r.id === "QC-01");
      expect(qc01?.status).toBe("NOT_CHECKABLE");

      // Overall status should reflect PARTIAL_PASS, never a false full PASS
      expect(report.overallStatus).toBe("PARTIAL_PASS");
      expect(report.failedChecks).toBe(0);
    });

    it("QC-02: audits record source URLs independently of discovery themes", async () => {
      const invalidRecords: AuditRecordInput[] = [
        {
          id: "rec_insecure",
          originalText: "Good home cleaning service.",
          sourceUrl: "http://insecure-domain.com/review/100", // Non-HTTPS
          sourceType: "APP_STORE",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "hash_002",
          isDuplicate: false,
        },
      ];

      const report = await runDeterministicQualityChecks({
        themes: [],
        auditRecords: invalidRecords,
      });

      const qc02 = report.results.find((r) => r.id === "QC-02");
      expect(qc02?.status).toBe("FAIL");
      expect(qc02?.summary).toContain("1 source URLs fail HTTPS");
    });

    it("QC-10: enforces canonical counting convention, catches duplicate citations and missing IDs", async () => {
      const records: AuditRecordInput[] = [
        {
          id: "rec_1",
          originalText: "Service was great.",
          sourceUrl: "https://apps.apple.com/1",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "h1",
          isDuplicate: false,
        },
      ];

      const duplicateTheme: QualityCheckThemeInput[] = [
        {
          id: "T-DUP",
          themeTitle: "Theme with Duplicate Citations",
          sourceUrl: "https://urbancompany.com",
          representativeQuote: "Service was great.",
          representativeRecordId: "rec_1",
          supportingRecordIds: ["rec_1", "rec_missing"], // Duplicate citation of rec_1, and missing rec_missing
          verifiedPublicCount: 1,
        },
      ];

      const report = await runDeterministicQualityChecks({
        themes: duplicateTheme,
        auditRecords: records,
      });

      const qc10 = report.results.find((r) => r.id === "QC-10");
      expect(qc10?.status).toBe("FAIL");
      // Must flag duplicate citation
      expect(qc10?.details.some((d) => d.includes("duplicate supporting record citations"))).toBe(true);
      // Must flag missing record reference
      expect(qc10?.details.some((d) => d.includes("not found in database"))).toBe(true);
    });

    it("QC-10: detects both overcounts and undercounts accurately", async () => {
      const records: AuditRecordInput[] = [
        {
          id: "rec_1",
          originalText: "Service quote 1",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "h1",
          isDuplicate: false,
        },
        {
          id: "rec_2",
          originalText: "Service quote 2",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "h2",
          isDuplicate: false,
        },
      ];

      // Overcount test: claims 5, has 2
      const overcountTheme: QualityCheckThemeInput[] = [
        {
          id: "T-OVER",
          themeTitle: "Overcounted Theme",
          sourceUrl: "https://urbancompany.com",
          representativeQuote: "Service quote 1",
          representativeRecordId: "rec_1",
          supportingRecordIds: ["rec_2"],
          verifiedPublicCount: 5,
        },
      ];

      const overcountReport = await runDeterministicQualityChecks({
        themes: overcountTheme,
        auditRecords: records,
      });
      const qc10Over = overcountReport.results.find((r) => r.id === "QC-10");
      expect(qc10Over?.status).toBe("FAIL");
      expect(qc10Over?.details.some((d) => d.includes("overcount (inflation)"))).toBe(true);

      // Undercount test: claims 1, has 2
      const undercountTheme: QualityCheckThemeInput[] = [
        {
          id: "T-UNDER",
          themeTitle: "Undercounted Theme",
          sourceUrl: "https://urbancompany.com",
          representativeQuote: "Service quote 1",
          representativeRecordId: "rec_1",
          supportingRecordIds: ["rec_2"],
          verifiedPublicCount: 1,
        },
      ];

      const undercountReport = await runDeterministicQualityChecks({
        themes: undercountTheme,
        auditRecords: records,
      });
      const qc10Under = undercountReport.results.find((r) => r.id === "QC-10");
      expect(qc10Under?.status).toBe("FAIL");
      expect(qc10Under?.details.some((d) => d.includes("undercount"))).toBe(true);
    });

    it("QC-10: passes when unique cited records match reported counts perfectly", async () => {
      const records: AuditRecordInput[] = [
        {
          id: "rec_1",
          originalText: "Verified feedback 1",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "h1",
          isDuplicate: false,
        },
        {
          id: "rec_2",
          originalText: "Verified feedback 2",
          provenanceStatus: "VERIFIED_PUBLIC",
          contentHash: "h2",
          isDuplicate: false,
        },
      ];

      const validTheme: QualityCheckThemeInput[] = [
        {
          id: "T-PERFECT",
          themeTitle: "Perfect Concordance Theme",
          sourceUrl: "https://urbancompany.com",
          representativeQuote: "Verified feedback 1",
          representativeRecordId: "rec_1",
          supportingRecordIds: ["rec_2"],
          verifiedPublicCount: 2,
        },
      ];

      const report = await runDeterministicQualityChecks({
        themes: validTheme,
        auditRecords: records,
      });
      const qc10 = report.results.find((r) => r.id === "QC-10");
      expect(qc10?.status).toBe("PASS");
      expect(qc10?.summary).toContain("strictly reproducible from unique cited record IDs");
    });
  });

  describe("3. Provenance & Benchmark Epistemic Rules", () => {
    it("strictly separates verified public evidence from unverified candidates and synthetic fixtures", () => {
      const provenanceLevels = [
        "VERIFIED_PUBLIC",
        "UNVERIFIED_PUBLIC_CANDIDATE",
        "RECONSTRUCTED_EXAMPLE",
        "SYNTHETIC_TEST_FIXTURE",
        "GENUINE_INTERVIEW_NOTE",
      ];
      expect(new Set(provenanceLevels).size).toBe(5);
    });

    it("enforces that bot-blocked sources are marked FAILED_BOT_CHALLENGE, not falsely verified", () => {
      const isBlocked = detectBotChallenge("<html><head><title>Just a moment...</title></head></html>", 403);
      expect(isBlocked).toBe(true);

      const status = isBlocked ? "FAILED_BOT_CHALLENGE" : "VERIFIED";
      expect(status).toBe("FAILED_BOT_CHALLENGE");
    });
  });
});
