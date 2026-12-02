/**
 * Urban Company Consumer Growth — 5-Factor Opportunity Prioritization Engine
 *
 * Preserved Phase 3A Weighting Model (1.0 to 5.0 per factor):
 * - Severity:                    25% (0.25)
 * - Evidence Strength & Diversity: 25% (0.25)
 * - Potential 90-Day Repeat Impact: 20% (0.20)
 * - Customer-Side Addressability: 15% (0.15)
 * - Assignment Feasibility:       15% (0.15)
 *
 * Weighted Priority Score = 0.25(Severity) + 0.25(Evidence) + 0.20(RepeatImpact) + 0.15(Addressability) + 0.15(Feasibility)
 * Normalized 0–100 Score = (Weighted Priority Score / 5.0) * 100
 */

export interface OpportunityScoringWeights {
  severityWeight: number;
  evidenceWeight: number;
  repeatImpactWeight: number;
  addressabilityWeight: number;
  feasibilityWeight: number;
}

export const UC_DEFAULT_SCORING_WEIGHTS: OpportunityScoringWeights = {
  severityWeight: 0.25,
  evidenceWeight: 0.25,
  repeatImpactWeight: 0.20,
  addressabilityWeight: 0.15,
  feasibilityWeight: 0.15,
};

export interface OpportunityScoringInputs {
  severityScore: number; // 1.0 to 5.0
  evidenceStrengthScore: number; // 1.0 to 5.0
  potentialRepeatImpactScore: number; // 1.0 to 5.0
  customerAddressabilityScore: number; // 1.0 to 5.0
  assignmentFeasibilityScore: number; // 1.0 to 5.0
  constraintsVerifiedZeroCost?: boolean;
  noDiscountNoPartnerSupplyChange?: boolean;
}

export interface OpportunityScoreResult {
  weightedScoreOutOf5: number;
  normalizedScoreOutOf100: number;
  passesCustomerSideGuardrails: boolean;
  formulaDisplay: string;
}

function clamp1To5(val: number): number {
  return Math.min(5.0, Math.max(1.0, val));
}

export function calculateUrbanCompanyOpportunityScore(
  inputs: OpportunityScoringInputs,
  weights: OpportunityScoringWeights = UC_DEFAULT_SCORING_WEIGHTS
): OpportunityScoreResult {
  const sev = clamp1To5(inputs.severityScore);
  const evi = clamp1To5(inputs.evidenceStrengthScore);
  const rep = clamp1To5(inputs.potentialRepeatImpactScore);
  const adr = clamp1To5(inputs.customerAddressabilityScore);
  const fea = clamp1To5(inputs.assignmentFeasibilityScore);

  const weighted = parseFloat(
    (
      weights.severityWeight * sev +
      weights.evidenceWeight * evi +
      weights.repeatImpactWeight * rep +
      weights.addressabilityWeight * adr +
      weights.feasibilityWeight * fea
    ).toFixed(3)
  );

  const normalized = parseFloat(((weighted / 5.0) * 100).toFixed(1));
  const passesCustomerSideGuardrails =
    inputs.constraintsVerifiedZeroCost !== false &&
    inputs.noDiscountNoPartnerSupplyChange !== false;

  const formulaDisplay = `0.25(${sev}) + 0.25(${evi}) + 0.20(${rep}) + 0.15(${adr}) + 0.15(${fea}) = ${weighted}/5.0 (${normalized}/100)`;

  return {
    weightedScoreOutOf5: weighted,
    normalizedScoreOutOf100: normalized,
    passesCustomerSideGuardrails,
    formulaDisplay,
  };
}
