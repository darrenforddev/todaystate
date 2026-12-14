import type {
  ConfidenceEvidence,
} from "@/engine/confidence/confidenceEvidence";

export interface MarketExplanation {
  headline: string;
  positives: string[];
  negatives: string[];
  conclusion: string;
}

function countSignals(evidenceRecords: ConfidenceEvidence[]) {
  const supportiveCount = evidenceRecords.filter(
    (evidence) => evidence.signal === "supportive",
  ).length;

  const headwindCount = evidenceRecords.filter(
    (evidence) => evidence.signal === "contradictory",
  ).length;

  return {
    supportiveCount,
    headwindCount,
  };
}

function buildHeadline(
  evidenceRecords: ConfidenceEvidence[],
): string {
  const {
    supportiveCount,
    headwindCount,
  } = countSignals(evidenceRecords);

  if (supportiveCount > headwindCount) {
    return "Economic momentum remains supportive overall.";
  }

  if (headwindCount > supportiveCount) {
    return "Economic momentum is facing material headwinds.";
  }

  return "Economic signals are currently balanced.";
}

function buildConclusion(
  evidenceRecords: ConfidenceEvidence[],
): string {
  const {
    supportiveCount,
    headwindCount,
  } = countSignals(evidenceRecords);

  if (!evidenceRecords.length) return "No current comparisons are available.";
  return `${supportiveCount} supportive signals and ${headwindCount} headwinds across ${evidenceRecords.length} current indicators.`;
}

export function getMarketExplanation(
  evidenceRecords: ConfidenceEvidence[],
): MarketExplanation {
  const positives = evidenceRecords
    .filter((evidence) => evidence.signal === "supportive")
    .map(
      (evidence) =>
        evidence.explanation ??
        `${evidence.name} is providing a supportive signal.`,
    );

  const negatives = evidenceRecords
    .filter((evidence) => evidence.signal === "contradictory")
    .map(
      (evidence) =>
        evidence.explanation ??
        `${evidence.name} is acting as a macroeconomic headwind.`,
    );

  return {
    headline: buildHeadline(evidenceRecords),
    positives,
    negatives,
    conclusion: buildConclusion(evidenceRecords),
  };
}
