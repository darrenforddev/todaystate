import type { ConfidenceEvidence } from "./confidence/confidenceEvidence";

export const maximumAge = 35;
export const series = [
  ["manufacturing-pmi", "Manufacturing PMI", 12],
  ["services-pmi", "Services PMI", 12],
  ["nonfarm-payrolls", "Nonfarm payrolls", 8],
  ["cpi-inflation", "CPI inflation", 6],
  ["building-permits", "Building permits", 8],
] as const;

export function utcDay() {
  return new Date().toISOString().slice(0, 10);
}

function day(date?: string) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const timestamp = Date.parse(date);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === date
    ? timestamp / 86400000 : NaN;
}

type Release = { reportPeriod: string; releasedAt: string };

// A revision to an older month cannot replace the latest report month.
// Same-period, same-day duplicates are ambiguous without a revision sequence.
export function latestRelease<T extends Release>(rows: readonly T[], asOf = utcDay()): T | undefined {
  const today = day(asOf);
  const candidates = rows.filter(row =>
    row && day(row.releasedAt) <= today &&
    day(row.reportPeriod + "-01") <= day(row.releasedAt)
  ).sort((a,b) => b.reportPeriod.localeCompare(a.reportPeriod) ||
    b.releasedAt.localeCompare(a.releasedAt));
  const [first, second] = candidates;
  if (second && first.reportPeriod === second.reportPeriod && first.releasedAt === second.releasedAt) {
    return undefined;
  }
  return first;
}

export function releaseStatus(row: ConfidenceEvidence | undefined, asOf: string) {
  const age = day(asOf) - day(row?.observedAt);
  const limit = Math.min(row?.maxAgeDays ?? maximumAge, maximumAge);
  if (!row || !Number.isFinite(age) || !Number.isInteger(limit) || limit < 0) return "Unavailable";
  if (age < 0) return "Future release";
  if (age > limit) return "Stale";
  if (!Number.isFinite(row.current)) return "Missing value";
  if (!Number.isFinite(row.previous)) return "Level only";
  return "Current";
}

export function reviewEvidence(rows: ConfidenceEvidence[], asOf = utcDay()) {
  return series.map(([id, name, weight]) => {
    const matches = rows.filter(r => r.id === id);
    const row = matches.length === 1 ? matches[0] : undefined;
    return { id, name, weight, row, status: releaseStatus(row, asOf) };
  });
}

export function currentEvidence(rows: ConfidenceEvidence[], asOf = utcDay()) {
  return reviewEvidence(rows, asOf).flatMap(({row, status}) =>
    row && status === "Current" ? [row] : []
  );
}
