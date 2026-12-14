import { reviewEvidence, utcDay } from "./releasePolicy";
import type { ConfidenceEvidence } from "./confidence/confidenceEvidence";
import { buildMacroEvidence } from "./macroEvidence";

export interface Driver {
  name: string;
  score: number;
  width: string;
  positive: boolean;
}

export function getDrivers(rows?: ConfidenceEvidence[], asOf = utcDay()): Driver[] {
  return reviewEvidence(rows ?? buildMacroEvidence([], asOf), asOf)
    .flatMap(({ name, row, status, weight }) => {
      if (status !== "Current" || !row || row.signal === "neutral") return [];
      return [{ name, score: weight, positive: row.signal === "supportive",
        width: Math.round(weight / 12 * 100) + "%" }];
    });
}
