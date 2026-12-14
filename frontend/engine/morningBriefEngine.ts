import type {
  ConfidenceEvidence,
} from "./confidence/confidenceEvidence";
import { getMarketExplanation } from "./explainEngine";

export interface MorningBrief {
  headline: string;
  summary: string;
  opportunity: string;
  opportunityText: string;
  risk: string;
  riskText: string;
  focus: string;
}

export function getMorningBrief(
  evidenceRecords: ConfidenceEvidence[],
): MorningBrief {
  const explanation =
    getMarketExplanation(evidenceRecords);

  return {
    headline: explanation.headline,
    summary: explanation.conclusion,
    opportunity: "Supportive evidence",
    opportunityText: explanation.positives[0] ?? "No supportive signals.",
    risk: "Headwinds",
    riskText: explanation.negatives[0] ?? "No headwinds identified.",
    focus: "Check the release dates before interpreting changes.",
  };
}
