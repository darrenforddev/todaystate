import type { PricePoint } from "../todayScore/providers/priceHistory";
import type { ProviderCompanyIdentity } from "../todayScore/providers/types";

const EODHD_BASE_URL = "https://eodhd.com/api/eod";
const REQUEST_TIMEOUT_MS = 15_000;
const SEARCH_WINDOW_DAYS = 14;

const EODHD_EXCHANGE_BY_MIC: Readonly<Record<string, string>> = {
  ARCX: "US",
  BATS: "US",
  XASE: "US",
  XNAS: "US",
  XNYS: "US",
  XLON: "LSE",
  XSTO: "ST",
  XETR: "XETRA",
  XPAR: "PA",
  XAMS: "AS",
  XBRU: "BR",
  XLIS: "LS",
  XMIL: "MI",
  XMAD: "MC",
  XSWX: "SW",
  XHEL: "HE",
  XCSE: "CO",
  XOSL: "OL",
  XWBO: "VI",
  XWAR: "WAR",
};

export interface EodhdHistoricalCloseResult {
  point: PricePoint;
  providerName: "EODHD";
}

function addUtcDays(date: string, days: number): string {
  const timestamp = Date.parse(`${date}T00:00:00Z`);

  return new Date(timestamp + days * 24 * 60 * 60 * 1_000)
    .toISOString()
    .slice(0, 10);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return null;
  }

  return value as Record<string, unknown>;
}

function readClose(value: unknown): number | undefined {
  const parsed = typeof value === "number" ? value : Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function getEodhdExchangeCode(exchangeMic: string): string | undefined {
  return EODHD_EXCHANGE_BY_MIC[exchangeMic.trim().toUpperCase()];
}

export function buildEodhdSymbol(identity: ProviderCompanyIdentity): string {
  const exchange = getEodhdExchangeCode(identity.exchangeMic);

  if (!exchange) {
    throw new Error(
      `EODHD does not have a configured exchange mapping for ${identity.exchangeMic}.`,
    );
  }

  const ticker = identity.ticker.trim().toUpperCase();

  if (!ticker) {
    throw new Error("EODHD requires a ticker symbol.");
  }

  return `${ticker}.${exchange}`;
}

export function parseEodhdPricePoints(payload: unknown): PricePoint[] {
  if (!Array.isArray(payload)) {
    return [];
  }

  return payload
    .flatMap((value) => {
      const record = asRecord(value);
      const date = record?.date;
      const close = readClose(record?.close);
      const timestamp =
        typeof date === "string"
          ? Date.parse(`${date}T00:00:00Z`)
          : Number.NaN;

      if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(timestamp) ||
        close === undefined
      ) {
        return [];
      }

      return [{ date, timestamp, close }];
    })
    .sort((left, right) => left.timestamp - right.timestamp);
}

function readProviderMessage(payload: unknown): string | undefined {
  const record = asRecord(payload);
  const message = record?.message ?? record?.error;

  return typeof message === "string" && message.trim()
    ? message.trim()
    : undefined;
}

export function hasEodhdApiToken(): boolean {
  return Boolean(process.env.EODHD_API_TOKEN?.trim());
}

export async function fetchEodhdHistoricalClose(
  identity: ProviderCompanyIdentity,
  requestedDate: string,
  direction: "at-or-after" | "at-or-before",
  options: {
    apiToken?: string;
    request?: typeof fetch;
  } = {},
): Promise<EodhdHistoricalCloseResult> {
  const apiToken = options.apiToken ?? process.env.EODHD_API_TOKEN?.trim();

  if (!apiToken) {
    throw new Error("EODHD_API_TOKEN is not configured.");
  }

  const symbol = buildEodhdSymbol(identity);
  const url = new URL(`${EODHD_BASE_URL}/${encodeURIComponent(symbol)}`);
  url.searchParams.set(
    "from",
    direction === "at-or-before"
      ? addUtcDays(requestedDate, -SEARCH_WINDOW_DAYS)
      : requestedDate,
  );
  url.searchParams.set(
    "to",
    direction === "at-or-after"
      ? addUtcDays(requestedDate, SEARCH_WINDOW_DAYS)
      : requestedDate,
  );
  url.searchParams.set("period", "d");
  url.searchParams.set("fmt", "json");
  url.searchParams.set("api_token", apiToken);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await (options.request ?? fetch)(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    let payload: unknown = null;

    try {
      payload = await response.json();
    } catch {
      // The status-based error below is more useful than a JSON parse failure.
    }

    if (!response.ok) {
      const providerMessage = readProviderMessage(payload);

      throw new Error(
        providerMessage
          ? `EODHD rejected the historical price request: ${providerMessage}`
          : `EODHD rejected the historical price request (HTTP ${response.status}).`,
      );
    }

    const points = parseEodhdPricePoints(payload);
    const point =
      direction === "at-or-after"
        ? points.find((candidate) => candidate.date >= requestedDate)
        : [...points]
            .reverse()
            .find((candidate) => candidate.date <= requestedDate);

    if (!point) {
      throw new Error(
        `${identity.ticker} has no EODHD market close ${direction.replaceAll("-", " ")} ${requestedDate}.`,
      );
    }

    return { point, providerName: "EODHD" };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The EODHD historical price request timed out.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
