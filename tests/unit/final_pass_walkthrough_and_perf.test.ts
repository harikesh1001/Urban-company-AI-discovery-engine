import { describe, expect, it } from "vitest";
import {
  GUIDED_SCENARIOS,
  getActiveScenarioStep,
} from "@/components/companion/GuidedWalkthrough";
import {
  getOrComputeCached,
  invalidateCacheKey,
  invalidateCachePrefix,
} from "@/lib/ttlCache";

describe("Final Pass: Guided Walkthrough & Product Value", () => {
  it("defines expectedActions and unique Product Value explanations for every step across all 4 scenarios", () => {
    expect(GUIDED_SCENARIOS).toHaveLength(4);
    const seenPainPoints = new Set<string>();

    for (const scenario of GUIDED_SCENARIOS) {
      expect(scenario.steps.length).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < scenario.steps.length; i++) {
        const step = getActiveScenarioStep(scenario.id, i + 1);
        expect(step).not.toBeNull();
        expect(step!.expectedActions.length).toBeGreaterThan(0);
        expect(step!.productValue.painPoint.length).toBeGreaterThan(20);
        expect(step!.productValue.whatWeIntroduced.length).toBeGreaterThan(20);
        expect(step!.productValue.howItImproves.length).toBeGreaterThan(20);
        expect(step!.productValue.customerOutcome.length).toBeGreaterThan(15);
        expect(step!.productValue.researchConnection.length).toBeGreaterThan(20);
        expect(seenPainPoints.has(step!.productValue.painPoint)).toBe(false);
        seenPainPoints.add(step!.productValue.painPoint);
      }
    }
  });

  it("exposes cache invalidation helpers without breaking Vitest isolation", async () => {
    let calls = 0;
    const val = await getOrComputeCached("test:key:1", 60_000, async () => {
      calls += 1;
      return "ok";
    });
    expect(val).toBe("ok");
    expect(calls).toBe(1);
    invalidateCacheKey("test:key:1");
    invalidateCachePrefix("test:");
  });
});
