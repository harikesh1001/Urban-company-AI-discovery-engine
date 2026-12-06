export type SyntheticScenarioDomain =
  | "HOME_CLEANING"
  | "AC_SERVICING"
  | "APPLIANCE_REPAIR"
  | "SALON_SPA"
  | "PLUMBING_ELECTRICAL"
  | "BOOKING_RESCHEDULING"
  | "PROFESSIONAL_ASSIGNMENT"
  | "PRICING_ADD_ONS"
  | "SERVICE_COMPLETION"
  | "POST_SERVICE_COMPLAINTS"
  | "REFUNDS_RESOLUTION"
  | "REPEAT_BOOKING";

export type SyntheticIntendedUse =
  | "PRODUCT_OPPORTUNITY_EXPLORATION"
  | "CUSTOMER_JOURNEY_PROTOTYPING"
  | "MVP_WORKFLOW_DESIGN"
  | "EDGE_CASE_TESTING";

export interface SyntheticScenario {
  id: string;
  title: string;
  domain: SyntheticScenarioDomain;
  serviceCategory:
    | "HOME_CLEANING"
    | "AC_APPLIANCE"
    | "SALON_SPA"
    | "REPAIR_MAINTENANCE"
    | "MULTI_CATEGORY";
  journeyStage:
    | "DISCOVERY"
    | "PRE_BOOKING"
    | "FULFILLMENT_DELIVERY"
    | "POST_SERVICE"
    | "REBOOKING_INTENT";
  intendedUse: SyntheticIntendedUse;
  provenance: "SYNTHETIC_SCENARIO";
  isEmpirical: false;
  excludedFromEmpiricalDenominator: true;
  scenarioText: string;
  expectedSignals: string[];
  linkedHypothesis: string;
}

export const SYNTHETIC_SCENARIO_LIBRARY: SyntheticScenario[] = [
  {
    id: "syn-home-cleaning-01",
    title: "Deep bathroom cleaning missed grout & exhaust fan",
    domain: "HOME_CLEANING",
    serviceCategory: "HOME_CLEANING",
    journeyStage: "FULFILLMENT_DELIVERY",
    intendedUse: "MVP_WORKFLOW_DESIGN",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Customer booked an intensive bathroom cleaning package; tiles were scrubbed but grout corners and exhaust fan blades were skipped when the partner rushed to finish early.",
    expectedSignals: ["SERVICE_QUALITY", "FULFILLMENT_DELIVERY", "NEGATIVE"],
    linkedHypothesis: "Structured pre-sign-off room checklist may reduce missed-spot disputes.",
  },
  {
    id: "syn-ac-servicing-01",
    title: "Seasonal split-AC foam-jet servicing & filter recovery",
    domain: "AC_SERVICING",
    serviceCategory: "AC_APPLIANCE",
    journeyStage: "SERVICE_COMPLETION" as unknown as SyntheticScenario["journeyStage"],
    intendedUse: "CUSTOMER_JOURNEY_PROTOTYPING",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Pre-summer split-AC foam-jet service completed on time; technician documented pre/post coil temperature delta and reminded household of 90-day filter wash.",
    expectedSignals: ["NONE_OR_PRAISE", "POSITIVE", "REPEAT_BOOKING"],
    linkedHypothesis: "Post-service maintenance log in Companion improves 90-day care recall.",
  },
  {
    id: "syn-appliance-repair-01",
    title: "Washing machine PCB diagnosis & spare-part quote variance",
    domain: "APPLIANCE_REPAIR",
    serviceCategory: "AC_APPLIANCE",
    journeyStage: "FULFILLMENT_DELIVERY",
    intendedUse: "PRODUCT_OPPORTUNITY_EXPLORATION",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Front-load washer stopped draining; technician quoted a PCB replacement outside the base inspection fee without showing an itemized rate-card breakdown in-app.",
    expectedSignals: ["PRICING_SURCHARGES", "NEGATIVE"],
    linkedHypothesis: "In-app itemized spare-part approval reduces post-visit billing distrust.",
  },
  {
    id: "syn-salon-spa-01",
    title: "At-home salon hygiene & setup consistency",
    domain: "SALON_SPA",
    serviceCategory: "SALON_SPA",
    journeyStage: "FULFILLMENT_DELIVERY",
    intendedUse: "CUSTOMER_JOURNEY_PROTOTYPING",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Beautician arrived with sealed single-use kits, laid out sanitized sheets, and completed the facial calmly without upselling extra serums.",
    expectedSignals: ["NONE_OR_PRAISE", "POSITIVE"],
    linkedHypothesis: "Zero-pressure hygiene standards drive positive salon word-of-mouth.",
  },
  {
    id: "syn-plumbing-electrical-01",
    title: "Concealed bathroom tap leak & MCB trip follow-up",
    domain: "PLUMBING_ELECTRICAL",
    serviceCategory: "REPAIR_MAINTENANCE",
    journeyStage: "POST_SERVICE",
    intendedUse: "EDGE_CASE_TESTING",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Plumber replaced a concealed mixer cartridge, but slow seepage returned 48 hours later requiring a warranty revisit under the 30-day service guarantee.",
    expectedSignals: ["SERVICE_QUALITY", "WARRANTY_SUPPORT", "NEGATIVE"],
    linkedHypothesis: "48-hour automated check-in catches recurring leaks before churn.",
  },
  {
    id: "syn-booking-rescheduling-01",
    title: "Weekend slot shortage & last-minute reschedule",
    domain: "BOOKING_RESCHEDULING",
    serviceCategory: "MULTI_CATEGORY",
    journeyStage: "PRE_BOOKING",
    intendedUse: "EDGE_CASE_TESTING",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Customer booked a Saturday 10 AM slot, received an automated reschedule notice 40 minutes prior, and struggled to find an alternative same-day slot.",
    expectedSignals: ["TIMING_DELAYS", "APP_UX", "NEGATIVE"],
    linkedHypothesis: "Proactive backup-slot guarantees mitigate last-minute cancellation churn.",
  },
  {
    id: "syn-professional-assignment-01",
    title: "Repeated partner reassignment before arrival",
    domain: "PROFESSIONAL_ASSIGNMENT",
    serviceCategory: "HOME_CLEANING",
    journeyStage: "PRE_BOOKING",
    intendedUse: "PRODUCT_OPPORTUNITY_EXPLORATION",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Assigned professional changed twice in the app before arrival, leaving the customer uncertain whether the incoming specialist had the required vacuum equipment.",
    expectedSignals: ["TIMING_DELAYS", "APP_UX", "NEGATIVE"],
    linkedHypothesis: "Live equipment-readiness confirmation lowers pre-arrival anxiety.",
  },
  {
    id: "syn-pricing-addons-01",
    title: "Unrequested gas-top-up add-on during routine AC wash",
    domain: "PRICING_ADD_ONS",
    serviceCategory: "AC_APPLIANCE",
    journeyStage: "FULFILLMENT_DELIVERY",
    intendedUse: "PRODUCT_OPPORTUNITY_EXPLORATION",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Customer booked a standard AC jet wash; technician claimed gas pressure was low and demanded an extra add-on charge directly via UPI without pressure-gauge evidence.",
    expectedSignals: ["PRICING_SURCHARGES", "PROFESSIONAL_CONDUCT", "NEGATIVE"],
    linkedHypothesis: "Transparent diagnostic proof-before-upsell protects trust.",
  },
  {
    id: "syn-service-completion-01",
    title: "OTP closure before post-work cleanup",
    domain: "SERVICE_COMPLETION",
    serviceCategory: "REPAIR_MAINTENANCE",
    journeyStage: "FULFILLMENT_DELIVERY",
    intendedUse: "MVP_WORKFLOW_DESIGN",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Electrician requested the job-completion OTP immediately after mounting the ceiling fan, leaving drilling dust and packaging debris on the floor.",
    expectedSignals: ["SERVICE_QUALITY", "PROFESSIONAL_CONDUCT", "NEGATIVE"],
    linkedHypothesis: "Pre-OTP completion checklist reminds customers to verify cleanup first.",
  },
  {
    id: "syn-post-service-complaints-01",
    title: "Chatbot loop when reporting post-service damage",
    domain: "POST_SERVICE_COMPLAINTS",
    serviceCategory: "HOME_CLEANING",
    journeyStage: "POST_SERVICE",
    intendedUse: "EDGE_CASE_TESTING",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Customer tried reporting a scratched wooden cabinet after sofa cleaning, but the in-app support bot looped through generic FAQ articles without opening a human callback.",
    expectedSignals: ["APP_UX", "WARRANTY_SUPPORT", "NEGATIVE"],
    linkedHypothesis: "Direct photo-backed warranty escalation bypasses frustrating bot loops.",
  },
  {
    id: "syn-refunds-resolution-01",
    title: "Partial refund approved after delayed inspection",
    domain: "REFUNDS_RESOLUTION",
    serviceCategory: "AC_APPLIANCE",
    journeyStage: "POST_SERVICE",
    intendedUse: "MVP_WORKFLOW_DESIGN",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: After a botched RO filter installation, escalation to a senior specialist resulted in a free re-visit and partial refund, restoring baseline satisfaction despite the initial delay.",
    expectedSignals: ["WARRANTY_SUPPORT", "MIXED", "COUNTEREVIDENCE_CONTEXT"],
    linkedHypothesis: "Fast warranty recovery can salvage repeat intent after initial failure.",
  },
  {
    id: "syn-repeat-booking-01",
    title: "Preferred-professional rebooking across quarterly maintenance",
    domain: "REPEAT_BOOKING",
    serviceCategory: "MULTI_CATEGORY",
    journeyStage: "REBOOKING_INTENT",
    intendedUse: "CUSTOMER_JOURNEY_PROTOTYPING",
    provenance: "SYNTHETIC_SCENARIO",
    isEmpirical: false,
    excludedFromEmpiricalDenominator: true,
    scenarioText:
      "Synthetic scenario: Household had a smooth AC and plumbing visit 6 months ago and wants to rebook the same vetted technician for seasonal maintenance without re-explaining home layout.",
    expectedSignals: ["REPEAT_REPORTED", "POSITIVE", "REBOOKING_INTENT"],
    linkedHypothesis: "Service memory + preferred-pro continuity encourages organic repeat booking.",
  },
];
