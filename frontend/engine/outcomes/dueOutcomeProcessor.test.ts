import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  assertComparableOutcomePrice,
  processDueOutcomes,
  type DueOutcomeProcessorDependencies,
} from "./dueOutcomeProcessor";

import type {
  OutcomeHorizon,
  SelectionDecision,
  SelectionOutcomeRecord,
} from "./types";

function buildRecord(
  input: {
    selectionId: string;
    measurementDate: string;
    decision?: SelectionDecision;
    horizon?: OutcomeHorizon;
  },
): SelectionOutcomeRecord {
  return {
    selection: {
      selectionId: input.selectionId,
      companyId: `company-${input.selectionId}`,
      ticker: input.selectionId.toUpperCase(),
      companyName: `Company ${input.selectionId}`,
      exchangeMic: "XNAS",
      quoteCurrency: "USD",
      decision: input.decision ?? "long",
      selectedAt: "2026-09-01",
      entryPrice: 100,
      todayScore: 80,
      qualityScore: 82,
      valueScore: 75,
      momentumScore: 83,
      benchmarkId: "benchmark-spy",
      benchmarkName: "S&P 500 ETF",
      benchmarkTicker: "SPY",
      benchmarkExchangeMic: "ARCX",
      benchmarkQuoteCurrency: "USD",
      benchmarkEntryPrice: 100,
      thesis: "Test thesis",
      risks: ["Test risk"],
    },
    outcomes: [
      {
        horizon: input.horizon ?? "one-month",
        measurementDate: input.measurementDate,
        status: "pending",
      },
    ],
  };
}

function buildDependencies(
  records: SelectionOutcomeRecord[],
): DueOutcomeProcessorDependencies {
  return {
    loadRecords: vi.fn().mockResolvedValue(records),
    loadPrice: vi.fn().mockImplementation(
      async (identity: { ticker: string }) => ({
        close: identity.ticker === "SPY" ? 101 : 104,
        marketDate: "2026-10-01",
        providerName: "Test provider",
      }),
    ),
    saveReview: vi.fn().mockResolvedValue(true),
  };
}

describe("processDueOutcomes", () => {
  it("rejects an implausible live-to-entry price scale", () => {
    expect(() =>
      assertComparableOutcomePrice("NXT", 100, 15_355),
    ).toThrow("not comparable with entry price");

    expect(() =>
      assertComparableOutcomePrice("NXT", 100, 153.55),
    ).not.toThrow();
  });

  it("does not save a result when a fetched price has an implausible scale", async () => {
    const record = buildRecord({
      selectionId: "demo-scale",
      measurementDate: "2026-10-01",
    });
    const dependencies = buildDependencies([record]);

    dependencies.loadPrice = vi.fn().mockImplementation(
      async (identity: { ticker: string }) => ({
        close: identity.ticker === "SPY" ? 105 : 15_355,
        marketDate: "2026-10-01",
        providerName: "Test provider",
      }),
    );

    const summary = await processDueOutcomes(
      { asOfDate: "2026-11-15", limit: 20 },
      dependencies,
    );

    expect(summary.completedCount).toBe(0);
    expect(summary.failedCount).toBe(1);
    expect(summary.items[0].message).toContain(
      "not comparable with entry price",
    );
    expect(dependencies.saveReview).not.toHaveBeenCalled();
  });

  it("processes only pending outcomes due by the as-of date", async () => {
    const due = buildRecord({
      selectionId: "due",
      measurementDate: "2026-10-01",
    });
    const future = buildRecord({
      selectionId: "future",
      measurementDate: "2026-12-01",
    });
    const completed = buildRecord({
      selectionId: "completed",
      measurementDate: "2026-09-01",
    });
    completed.outcomes[0].status = "successful";

    const dependencies = buildDependencies([
      future,
      completed,
      due,
    ]);

    const summary = await processDueOutcomes(
      {
        asOfDate: "2026-11-15",
        limit: 20,
      },
      dependencies,
    );

    expect(summary.dueCount).toBe(1);
    expect(summary.completedCount).toBe(1);
    expect(summary.failedCount).toBe(0);
    expect(summary.items[0].selectionId).toBe("due");
    expect(summary.items[0].review?.relativeReturn).toBe(3);
    expect(summary.items[0].review?.status).toBe("successful");
    expect(dependencies.saveReview).toHaveBeenCalledTimes(1);
  });

  it("uses short-direction relative returns", async () => {
    const record = buildRecord({
      selectionId: "short",
      measurementDate: "2026-10-01",
      decision: "short",
    });
    const dependencies = buildDependencies([record]);

    dependencies.loadPrice = vi.fn().mockImplementation(
      async (identity: { ticker: string }) => ({
        close: identity.ticker === "SPY" ? 101 : 96,
        marketDate: "2026-10-01",
        providerName: "Test provider",
      }),
    );

    const summary = await processDueOutcomes(
      {
        asOfDate: "2026-11-15",
        limit: 20,
      },
      dependencies,
    );

    expect(summary.items[0].review?.relativeReturn).toBe(5);
    expect(summary.items[0].review?.status).toBe("successful");
  });

  it("isolates a price failure and continues with the next outcome", async () => {
    const failed = buildRecord({
      selectionId: "a-failed",
      measurementDate: "2026-10-01",
    });
    const completed = buildRecord({
      selectionId: "b-completed",
      measurementDate: "2026-10-02",
    });
    const dependencies = buildDependencies([
      completed,
      failed,
    ]);

    dependencies.loadPrice = vi.fn().mockImplementation(
      async (identity: { ticker: string }) => {
        if (identity.ticker === "A-FAILED") {
          throw new Error("Historical price unavailable.");
        }

        return {
          close: identity.ticker === "SPY" ? 101 : 104,
          marketDate: "2026-10-02",
          providerName: "Test provider",
        };
      },
    );

    const summary = await processDueOutcomes(
      {
        asOfDate: "2026-11-15",
        limit: 20,
      },
      dependencies,
    );

    expect(summary.failedCount).toBe(1);
    expect(summary.completedCount).toBe(1);
    expect(summary.remainingDueCount).toBe(1);
    expect(summary.items[0].status).toBe("failed");
    expect(summary.items[1].status).toBe("completed");
  });

  it("reports a concurrent update as skipped", async () => {
    const record = buildRecord({
      selectionId: "concurrent",
      measurementDate: "2026-10-01",
    });
    const dependencies = buildDependencies([record]);
    dependencies.saveReview = vi.fn().mockResolvedValue(false);

    const summary = await processDueOutcomes(
      {
        asOfDate: "2026-11-15",
        limit: 20,
      },
      dependencies,
    );

    expect(summary.completedCount).toBe(0);
    expect(summary.skippedCount).toBe(1);
    expect(summary.remainingDueCount).toBe(0);
    expect(summary.items[0].status).toBe("skipped");
  });

  it("processes the oldest due outcomes first and respects the limit", async () => {
    const newer = buildRecord({
      selectionId: "newer",
      measurementDate: "2026-10-02",
    });
    const older = buildRecord({
      selectionId: "older",
      measurementDate: "2026-10-01",
    });
    const dependencies = buildDependencies([newer, older]);

    const summary = await processDueOutcomes(
      {
        asOfDate: "2026-11-15",
        limit: 1,
      },
      dependencies,
    );

    expect(summary.dueCount).toBe(2);
    expect(summary.attemptedCount).toBe(1);
    expect(summary.remainingDueCount).toBe(1);
    expect(summary.items[0].selectionId).toBe("older");
  });

  it("reuses a shared benchmark price within the same batch", async () => {
    const first = buildRecord({
      selectionId: "first",
      measurementDate: "2026-10-01",
    });
    const second = buildRecord({
      selectionId: "second",
      measurementDate: "2026-10-01",
    });
    const dependencies = buildDependencies([first, second]);

    await processDueOutcomes(
      {
        asOfDate: "2026-11-15",
        limit: 20,
      },
      dependencies,
    );

    expect(dependencies.loadPrice).toHaveBeenCalledTimes(3);
  });
});
