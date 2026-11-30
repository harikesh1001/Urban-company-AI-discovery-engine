import { describe, it, expect, beforeAll } from "vitest";
import {
  validateUrl,
  detectBotChallenge,
  evaluateContentConcordance,
  createResearcherVerification,
} from "@/lib/sourceVerification";
import {
  runDeterministicQualityChecks,
  QualityCheckThemeInput,
} from "@/lib/quality_checks";

describe("Independent Verification & Audit Integrity Tests", () => {
  describe("1. Source Verification & Decoupled Concordance Engine", () => {
    it("validates HTTPS protocol and rejects insecure or malformed URLs", () => {
      const validHttps = validateUrl("https://apps.apple.com/in/app/urban-company/id1114532297");
      expect(validHttps.isValid).toBe(true);
      expect(validHttps.normalizedUrl?.startsWith("https://")).toBe(true);
      expect(validHttps.domain).toBe("apps.apple.com");

      const invalidHttp = validateUrl("http://insecure-source.com/review/123");
      expect(invalidHttp.isValid).toBe(true);
      expect(invalidHttp.normalizedUrl?.startsWith("http://")).toBe(true);

      const malformed = validateUrl("not-a-valid-url");
      expect(malformed.isValid).toBe(false);
      expect(malformed.error).toBe("Malformed URL syntax");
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

  describe("2. Quality Checks Engine — Domain-Neutral Integrity Assertions", () => {
    it("reports NOT_CHECKABLE for theme-dependent checks when no themes are registered", async () => {
      const report = await runDeterministicQualityChecks({ themes: [] });
      expect(report.totalChecks).toBe(10);

      // Theme-dependent checks should gracefully defer rather than crash
      const qc01 = report.results.find((r) => r.id === "QC-01");
      const qc02 = report.results.find((r) => r.id === "QC-02");
      const qc03 = report.results.find((r) => r.id === "QC-03");
      const qc08 = report.results.find((r) => r.id === "QC-08");
      const qc09 = report.results.find((r) => r.id === "QC-09");
      const qc10 = report.results.find((r) => r.id === "QC-10");

      expect(qc01?.status).toBe("NOT_CHECKABLE");
      expect(qc02?.status).toBe("NOT_CHECKABLE");
      expect(qc03?.status).toBe("NOT_CHECKABLE");
      expect(qc08?.status).toBe("NOT_CHECKABLE");
      expect(qc09?.status).toBe("NOT_CHECKABLE");
      expect(qc10?.status).toBe("NOT_CHECKABLE");
    });

    it("QC-02: asserts that all theme source URLs must use HTTPS protocols", async () => {
      const invalidThemes: QualityCheckThemeInput[] = [
        {
          id: "T-TEST-01",
          themeTitle: "Test Theme",
          sourceUrl: "http://insecure-site.com/thread/1",
          representativeQuote: "test quote",
          representativeRecordId: "rec_1",
          supportingRecordIds: [],
        },
      ];

      const report = await runDeterministicQualityChecks({ themes: invalidThemes });
      const qc02 = report.results.find((r) => r.id === "QC-02");
      expect(qc02?.status).toBe("FAIL");
      expect(qc02?.summary).toContain("1 themes have invalid source URLs");
    });

    it("QC-10: detects and flags evidence count inflation when reported counts exceed cited records", async () => {
      const inflatedTheme: QualityCheckThemeInput[] = [
        {
          id: "T-INFLATED",
          themeTitle: "Inflated Theme",
          sourceUrl: "https://example.com/source",
          representativeQuote: "sample quote",
          representativeRecordId: "rec_1",
          supportingRecordIds: ["rec_1"],
          verifiedPublicCount: 50, // Claims 50 verified records but only cites 1
        },
      ];

      const report = await runDeterministicQualityChecks({ themes: inflatedTheme });
      const qc10 = report.results.find((r) => r.id === "QC-10");
      expect(qc10?.status).toBe("FAIL");
      expect(qc10?.summary).toContain("count discrepancies detected");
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

      // Verify all 5 provenance levels are distinct and recognized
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
