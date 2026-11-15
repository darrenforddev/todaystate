import {
  calculateOutcomeReview,
  isOutcomeDue,
  type OutcomeReviewResult,
} from "./outcomeReview";

import type {
  OutcomeHorizon,
  SelectionOutcomeRecord,
  SelectionSnapshot,
} from "./types";

export interface DueOutcomePriceIdentity {
  companyId: string;
  companyName: string;
  ticker: string;
  exchangeMic: string;
}

export interface DueOutcomePrice {
  close: number;
  marketDate: string;
  providerName: string;
}

const MIN_COMPARABLE_PRICE_RATIO = 0.1;
const MAX_COMPARABLE_PRICE_RATIO = 10;

export function assertComparableOutcomePrice(
  ticker: string,
  entryPrice: number,
  reviewPrice: number,
): void {
  const ratio = reviewPrice / entryPrice;

  if (
    !Number.isFinite(ratio) ||
    ratio < MIN_COMPARABLE_PRICE_RATIO ||
    ratio > MAX_COMPARABLE_PRICE_RATIO
  ) {
    throw new Error(
      `Automatic processing stopped because ${ticker} review price ${reviewPrice} is not comparable with entry price ${entryPrice}. Check price units, corporate actions, or demonstration data before completing this outcome manually.`,
    );
  }
}

export interface DueOutcomeProcessorDependencies {
  loadRecords: () => Promise<SelectionOutcomeRecord[]>;
  loadPrice: (
    identity: DueOutcomePriceIdentity,
    measurementDate: string,
  ) => Promise<DueOutcomePrice>;
  saveReview: (
    review: OutcomeReviewResult,
  ) => Promise<boolean>;
}

export type DueOutcomeProcessingStatus =
  | "completed"
  | "skipped"
  | "failed";

export interface DueOutcomeProcessingItem {
  selectionId: string;
  companyName: string;
  ticker: string;
  horizon: OutcomeHorizon;
  measurementDate: string;
  status: DueOutcomeProcessingStatus;
  message: string;
  review?: OutcomeReviewResult;
  companyMarketDate?: string;
  benchmarkMarketDate?: string;
  providerName?: string;
}

export interface DueOutcomeProcessingSummary {
  asOfDate: string;
  limit: number;
  dueCount: number;
  attemptedCount: number;
  completedCount: number;
  skippedCount: number;
  failedCount: number;
  remainingDueCount: number;
  items: DueOutcomeProcessingItem[];
}

interface DueOutcomeCandidate {
  record: SelectionOutcomeRecord;
  outcome: SelectionOutcomeRecord["outcomes"][number];
}

function requireText(
  value: string | undefined,
  fieldName: string,
): string {
  const result = value?.trim();

  if (!result) {
    throw new Error(`${fieldName} is unavailable.`);
  }

  return result;
}

function buildCompanyIdentity(
  selection: SelectionSnapshot,
): DueOutcomePriceIdentity {
  return {
    companyId: selection.companyId,
    companyName: selection.companyName,
    ticker: selection.ticker,
    exchangeMic: requireText(
      selection.exchangeMic,
      "Company exchange MIC",
    ),
  };
}

function buildBenchmarkIdentity(
  selection: SelectionSnapshot,
): DueOutcomePriceIdentity {
  return {
    companyId: selection.benchmarkId,
    companyName: selection.benchmarkName,
    ticker: requireText(
      selection.benchmarkTicker,
      "Benchmark ticker",
    ),
    exchangeMic: requireText(
      selection.benchmarkExchangeMic,
      "Benchmark exchange MIC",
    ),
  };
}

function findDueOutcomes(
  records: SelectionOutcomeRecord[],
  asOfDate: string,
): DueOutcomeCandidate[] {
  return records
    .flatMap((record) =>
      record.outcomes
        .filter(
          (outcome) =>
            outcome.status === "pending" &&
            isOutcomeDue(
              outcome.measurementDate,
              asOfDate,
            ),
        )
        .map((outcome) => ({ record, outcome })),
    )
    .sort((left, right) => {
      const dateOrder =
        left.outcome.measurementDate.localeCompare(
          right.outcome.measurementDate,
        );

      if (dateOrder !== 0) {
        return dateOrder;
      }

      return left.record.selection.selectionId.localeCompare(
        right.record.selection.selectionId,
      );
    });
}

function failureMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The outcome could not be processed.";
}

export async function processDueOutcomes(
  input: {
    asOfDate: string;
    limit: number;
  },
  dependencies: DueOutcomeProcessorDependencies,
): Promise<DueOutcomeProcessingSummary> {
  if (!Number.isInteger(input.limit) || input.limit < 1) {
    throw new Error("Processing limit must be a positive integer.");
  }

  const records = await dependencies.loadRecords();
  const dueOutcomes = findDueOutcomes(
    records,
    input.asOfDate,
  );
  const candidates = dueOutcomes.slice(0, input.limit);
  const items: DueOutcomeProcessingItem[] = [];
  const priceCache = new Map<
    string,
    Promise<DueOutcomePrice>
  >();

  function loadPrice(
    identity: DueOutcomePriceIdentity,
    measurementDate: string,
  ): Promise<DueOutcomePrice> {
    const key = [
      identity.ticker,
      identity.exchangeMic,
      measurementDate,
    ].join(":");

    const cached = priceCache.get(key);

    if (cached) {
      return cached;
    }

    const pending = dependencies.loadPrice(
      identity,
      measurementDate,
    );

    priceCache.set(key, pending);

    return pending;
  }

  for (const candidate of candidates) {
    const { selection } = candidate.record;
    const { outcome } = candidate;

    try {
      if (
        selection.decision !== "long" &&
        selection.decision !== "short"
      ) {
        throw new Error(
          `Automatic processing does not support ${selection.decision} selections.`,
        );
      }

      const companyIdentity =
        buildCompanyIdentity(selection);
      const benchmarkIdentity =
        buildBenchmarkIdentity(selection);

      const companyPrice = await loadPrice(
        companyIdentity,
        outcome.measurementDate,
      );

      const benchmarkPrice = await loadPrice(
        benchmarkIdentity,
        outcome.measurementDate,
      );

      assertComparableOutcomePrice(
        selection.ticker,
        selection.entryPrice,
        companyPrice.close,
      );

      assertComparableOutcomePrice(
        requireText(
          selection.benchmarkTicker,
          "Benchmark ticker",
        ),
        selection.benchmarkEntryPrice,
        benchmarkPrice.close,
      );

      const review = calculateOutcomeReview({
        selectionId: selection.selectionId,
        decision: selection.decision,
        horizon: outcome.horizon,
        measurementDate: outcome.measurementDate,
        reviewedAt: input.asOfDate,
        companyEntryPrice: selection.entryPrice,
        companyReviewPrice: companyPrice.close,
        benchmarkEntryPrice:
          selection.benchmarkEntryPrice,
        benchmarkReviewPrice:
          benchmarkPrice.close,
      });

      const saved = await dependencies.saveReview(review);

      if (!saved) {
        items.push({
          selectionId: selection.selectionId,
          companyName: selection.companyName,
          ticker: selection.ticker,
          horizon: outcome.horizon,
          measurementDate: outcome.measurementDate,
          status: "skipped",
          message:
            "The outcome was already processed by another request.",
        });
        continue;
      }

      items.push({
        selectionId: selection.selectionId,
        companyName: selection.companyName,
        ticker: selection.ticker,
        horizon: outcome.horizon,
        measurementDate: outcome.measurementDate,
        status: "completed",
        message:
          "Prices were retrieved and the outcome was calculated.",
        review,
        companyMarketDate: companyPrice.marketDate,
        benchmarkMarketDate: benchmarkPrice.marketDate,
        providerName: companyPrice.providerName,
      });
    } catch (error) {
      items.push({
        selectionId: selection.selectionId,
        companyName: selection.companyName,
        ticker: selection.ticker,
        horizon: outcome.horizon,
        measurementDate: outcome.measurementDate,
        status: "failed",
        message: failureMessage(error),
      });
    }
  }

  const completedCount = items.filter(
    (item) => item.status === "completed",
  ).length;
  const skippedCount = items.filter(
    (item) => item.status === "skipped",
  ).length;
  const failedCount = items.filter(
    (item) => item.status === "failed",
  ).length;

  return {
    asOfDate: input.asOfDate,
    limit: input.limit,
    dueCount: dueOutcomes.length,
    attemptedCount: items.length,
    completedCount,
    skippedCount,
    failedCount,
    remainingDueCount: Math.max(
      0,
      dueOutcomes.length - completedCount - skippedCount,
    ),
    items,
  };
}
