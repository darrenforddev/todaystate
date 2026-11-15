import { describe, expect, it, vi } from "vitest";

import {
  buildEodhdSymbol,
  fetchEodhdHistoricalClose,
  getEodhdExchangeCode,
  parseEodhdPricePoints,
} from "./eodhdHistoricalClose";

const nextIdentity = {
  companyId: "next",
  companyName: "Next plc",
  ticker: "NXT",
  exchangeMic: "XLON",
};

describe("EODHD historical close fallback", () => {
  it("maps supported MICs and builds the London symbol", () => {
    expect(getEodhdExchangeCode("xlon")).toBe("LSE");
    expect(getEodhdExchangeCode("XNAS")).toBe("US");
    expect(buildEodhdSymbol(nextIdentity)).toBe("NXT.LSE");
  });

  it("rejects an exchange without an explicit mapping", () => {
    expect(() =>
      buildEodhdSymbol({ ...nextIdentity, exchangeMic: "XXXX" }),
    ).toThrow("configured exchange mapping");
  });

  it("parses valid prices, drops malformed rows, and sorts by date", () => {
    expect(
      parseEodhdPricePoints([
        { date: "2026-11-03", close: "82.5" },
        { date: "bad-date", close: 80 },
        { date: "2026-11-01", close: 0 },
        { date: "2026-11-02", close: 81 },
      ]),
    ).toEqual([
      {
        date: "2026-11-02",
        timestamp: Date.parse("2026-11-02T00:00:00Z"),
        close: 81,
      },
      {
        date: "2026-11-03",
        timestamp: Date.parse("2026-11-03T00:00:00Z"),
        close: 82.5,
      },
    ]);
  });

  it("selects the previous trading close for an at-or-before request", async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          { date: "2026-10-30", close: 80 },
          { date: "2026-11-02", close: 82 },
        ]),
        { status: 200 },
      ),
    );

    const result = await fetchEodhdHistoricalClose(
      nextIdentity,
      "2026-11-01",
      "at-or-before",
      { apiToken: "test-token", request },
    );

    expect(result.point).toMatchObject({ date: "2026-10-30", close: 80 });
    expect(result.providerName).toBe("EODHD");
    const requestedUrl = request.mock.calls[0]?.[0] as URL;
    expect(requestedUrl.pathname).toBe("/api/eod/NXT.LSE");
    expect(requestedUrl.searchParams.get("to")).toBe("2026-11-01");
  });

  it("does not include the API token in an HTTP error", async () => {
    const request = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: "Unauthorized" }), {
        status: 401,
      }),
    );

    await expect(
      fetchEodhdHistoricalClose(
        nextIdentity,
        "2026-11-01",
        "at-or-after",
        { apiToken: "secret-token", request },
      ),
    ).rejects.not.toThrow("secret-token");
  });
});
