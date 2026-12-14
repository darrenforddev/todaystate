import { latestRelease, utcDay, maximumAge } from "../engine/releasePolicy";
import { ismServicesHistory } from "@/data/evidence/ismServices";
import { ismManufacturingHistory } from "@/data/evidence/ismManufacturing";

export function getISMServicesHistory() {
  return ismServicesHistory;
}

export function getLatestISMServices(asOf = utcDay()) {
  return latestRelease(ismServicesHistory, asOf);
}

export function getISMManufacturingHistory() {
  return ismManufacturingHistory;
}

export function getLatestISMManufacturing(asOf = utcDay()) {
  return latestRelease(ismManufacturingHistory, asOf);
}

export function getManufacturingSummary(asOf = utcDay()) {
  const latest = getLatestISMManufacturing(asOf);

  if (!latest || !Number.isFinite(latest.manufacturingPMI) ||
      !Number.isFinite(latest.previousManufacturingPMI) ||
      Date.parse(asOf) - Date.parse(latest.releasedAt) > maximumAge * 86400000) return null;

  const change = Number((latest.manufacturingPMI - latest.previousManufacturingPMI).toFixed(1));

  return {
    value: latest.manufacturingPMI,
    previous: latest.previousManufacturingPMI,
    change,
    trend: change > 0 ? "Improving" : change < 0 ? "Weakening" : "Stable",
    status:
      latest.manufacturingPMI >= 50
        ? "Expansion"
        : "Contraction",
    assessment: latest.mbieAssessment,
    reportPeriod: latest.reportPeriod,
  };
}
export function getServicesSummary(asOf = utcDay()) {
  const latest = getLatestISMServices(asOf);

  if (!latest || !Number.isFinite(latest.servicesPMI) ||
      !Number.isFinite(latest.previousServicesPMI) ||
      Date.parse(asOf) - Date.parse(latest.releasedAt) > maximumAge * 86400000) return null;

  const change = Number((latest.servicesPMI - latest.previousServicesPMI).toFixed(1));

  return {
    value: latest.servicesPMI,
    previous: latest.previousServicesPMI,
    change,
    trend:
      change > 0
        ? "Improving"
        : change < 0
          ? "Weakening"
          : "Stable",
    status:
      latest.servicesPMI >= 50
        ? "Expansion"
        : "Contraction",
    assessment: latest.mbieAssessment,
    reportPeriod: latest.reportPeriod,
  };
}
