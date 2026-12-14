import { buildEvidence } from "./evidence/evidenceEngine";
import { convertToConfidenceEvidence } from "./confidence/confidenceEvidenceAdapter";
import type { ConfidenceEvidence, EvidenceUnit } from "./confidence/confidenceEvidence";
import { calculateMacroState } from "./macroState";
import { buildHistoricalPerformance } from "./outcomes/outcomeEvaluator";
import type { HistoricalOutcome } from "./outcomes/historicalOutcome";
import { ismManufacturingHistory } from "@/data/evidence/ismManufacturing";
import { ismServicesHistory } from "@/data/evidence/ismServices";
import { employmentHistory } from "@/data/evidence/employment";
import { inflationHistory } from "@/data/evidence/inflation";
import { housingHistory } from "@/data/evidence/housing";
import { latestRelease, maximumAge, currentEvidence, utcDay } from "./releasePolicy";

// Keep dated levels for the status panel. Only complete, current records may contribute.
export function buildMacroSnapshot(outcomes: HistoricalOutcome[], asOf = utcDay()) {
  const rows: ConfidenceEvidence[] = [];

  function add(
    id: string, name: string, source: string,
    row: { releasedAt: string; unit: EvidenceUnit; mbieAssessment: string } | undefined,
    current?: number, previous?: number | null,
  ) {
    if (!row || typeof current !== "number" || !Number.isFinite(current)) return;
    const metadata = {
      name, source, sourceType: "primary" as const, supportiveImpact: "positive" as const,
      observedAt: row.releasedAt, maxAgeDays: maximumAge, unit: row.unit,
    };
    if (typeof previous !== "number" || !Number.isFinite(previous)) {
      rows.push({ id, name, source, current, signal: "neutral", observedAt: row.releasedAt,
        maxAgeDays: maximumAge, unit: row.unit, sourceType: "primary" });
      return;
    }
    rows.push(convertToConfidenceEvidence(buildEvidence(id, current, previous), {
      ...metadata, explanation: row.mbieAssessment,
      historicalPerformance: buildHistoricalPerformance(outcomes, id),
    }));
  }

  const m = latestRelease(ismManufacturingHistory, asOf);
  const s = latestRelease(ismServicesHistory, asOf);
  const jobs = latestRelease(employmentHistory, asOf);
  const cpi = latestRelease(inflationHistory, asOf);
  const permits = latestRelease(housingHistory, asOf);
  add("manufacturing-pmi", "ISM Manufacturing PMI", "ISM", m, m?.manufacturingPMI, m?.previousManufacturingPMI);
  add("services-pmi", "ISM Services PMI", "ISM", s, s?.servicesPMI, s?.previousServicesPMI);
  add("nonfarm-payrolls", "US Nonfarm Payrolls", "BLS", jobs, jobs?.nonfarmPayrolls, jobs?.previousNonfarmPayrolls);
  add("cpi-inflation", "US CPI Inflation", "BLS", cpi, cpi?.cpiYearOverYear, cpi?.previousCpiYearOverYear);
  add("building-permits", "US Building Permits", "US Census Bureau", permits, permits?.buildingPermits, permits?.previousBuildingPermits);
  return rows;
}

export function buildMacroEvidence(outcomes: HistoricalOutcome[], asOf = utcDay()) {
  return currentEvidence(buildMacroSnapshot(outcomes, asOf), asOf);
}

export const macroEvidence = buildMacroEvidence([]);
export const macroState = calculateMacroState(macroEvidence);
