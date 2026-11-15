import {
  NextResponse,
} from "next/server";

import {
  processDueOutcomes,
} from "@/engine/outcomes/dueOutcomeProcessor";

import {
  fetchHistoricalClose,
} from "@/engine/outcomes/historicalClose";

import {
  getSelectionOutcomeRecords,
  saveCalculatedOutcomeIfPending,
} from "@/engine/outcomes/selectionOutcomeRepository";

interface ProcessDueRequestBody {
  asOfDate?: unknown;
  limit?: unknown;
}

const DEFAULT_LIMIT = 20;
const MAXIMUM_LIMIT = 50;

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function readAsOfDate(value: unknown): string {
  if (value === undefined || value === null || value === "") {
    return getTodayUtc();
  }

  if (typeof value !== "string") {
    throw new Error("As-of date must be text.");
  }

  const result = value.trim();
  const pattern = /^\d{4}-\d{2}-\d{2}$/;

  if (
    !pattern.test(result) ||
    new Date(`${result}T00:00:00Z`)
      .toISOString()
      .slice(0, 10) !== result
  ) {
    throw new Error(
      "As-of date must be a valid YYYY-MM-DD date.",
    );
  }

  if (result > getTodayUtc()) {
    throw new Error(
      "As-of date cannot be in the future.",
    );
  }

  return result;
}

function readLimit(value: unknown): number {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_LIMIT;
  }

  const result =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN;

  if (
    !Number.isInteger(result) ||
    result < 1 ||
    result > MAXIMUM_LIMIT
  ) {
    throw new Error(
      `Limit must be an integer from 1 to ${MAXIMUM_LIMIT}.`,
    );
  }

  return result;
}

export async function POST(request: Request) {
  try {
    const body =
      (await request.json()) as ProcessDueRequestBody;

    const asOfDate = readAsOfDate(body.asOfDate);
    const limit = readLimit(body.limit);

    const summary = await processDueOutcomes(
      { asOfDate, limit },
      {
        loadRecords: getSelectionOutcomeRecords,
        loadPrice: async (
          identity,
          measurementDate,
        ) =>
          fetchHistoricalClose(
            identity,
            measurementDate,
            "at-or-before",
          ),
        saveReview:
          saveCalculatedOutcomeIfPending,
      },
    );

    return NextResponse.json({
      success: true,
      summary,
    });
  } catch (error) {
    console.error(
      "Unable to process due outcomes:",
      error,
    );

    const message =
      error instanceof Error
        ? error.message
        : "Due outcomes could not be processed.";

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      {
        status: 400,
      },
    );
  }
}
