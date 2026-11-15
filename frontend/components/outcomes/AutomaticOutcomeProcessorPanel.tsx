"use client";

import { useMemo, useState } from "react";

import { isOutcomeDue } from "@/engine/outcomes/outcomeReview";

import type {
  DueOutcomeProcessingSummary,
} from "@/engine/outcomes/dueOutcomeProcessor";

import type {
  SelectionOutcomeRecord,
} from "@/engine/outcomes/types";

interface AutomaticOutcomeProcessorPanelProps {
  records: SelectionOutcomeRecord[];
  asOfDate: string;
  onProcessed?: () => void | Promise<void>;
}

interface ProcessDueApiResponse {
  success: boolean;
  summary?: DueOutcomeProcessingSummary;
  error?: string;
}

const BATCH_LIMIT = 20;

function formatHorizon(horizon: string): string {
  return horizon
    .split("-")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}

function formatSignedPercentage(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export default function AutomaticOutcomeProcessorPanel({
  records,
  asOfDate,
  onProcessed,
}: AutomaticOutcomeProcessorPanelProps) {
  const dueOutcomes = useMemo(
    () =>
      records.flatMap((record) =>
        record.outcomes
          .filter(
            (outcome) =>
              outcome.status === "pending" &&
              isOutcomeDue(
                outcome.measurementDate,
                asOfDate,
              ),
          )
          .map((outcome) => ({
            selectionId:
              record.selection.selectionId,
            companyName:
              record.selection.companyName,
            ticker: record.selection.ticker,
            horizon: outcome.horizon,
            measurementDate:
              outcome.measurementDate,
          })),
      ).sort((left, right) => {
        const dateOrder = left.measurementDate.localeCompare(
          right.measurementDate,
        );

        if (dateOrder !== 0) {
          return dateOrder;
        }

        return left.selectionId.localeCompare(
          right.selectionId,
        );
      }),
    [records, asOfDate],
  );

  const [isProcessing, setIsProcessing] =
    useState(false);
  const [summary, setSummary] =
    useState<DueOutcomeProcessingSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const batchSize = Math.min(
    dueOutcomes.length,
    BATCH_LIMIT,
  );

  async function handleProcessDueOutcomes(): Promise<void> {
    setErrorMessage("");

    if (batchSize === 0) {
      return;
    }

    const confirmed = window.confirm(
      `Process ${batchSize} due outcome${
        batchSize === 1 ? "" : "s"
      } using historical market prices?`,
    );

    if (!confirmed) {
      return;
    }

    setIsProcessing(true);

    try {
      const response = await fetch(
        "/api/selection-outcomes/process-due",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            asOfDate,
            limit: BATCH_LIMIT,
          }),
        },
      );

      const result =
        (await response.json()) as ProcessDueApiResponse;

      if (
        !response.ok ||
        !result.success ||
        !result.summary
      ) {
        throw new Error(
          result.error ??
            "Due outcomes could not be processed.",
        );
      }

      setSummary(result.summary);

      if (onProcessed) {
        await onProcessed();
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Due outcomes could not be processed.",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <section className="mt-8 rounded-3xl border border-violet-400/25 bg-[#0a1626] p-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-300">
            Automatic Outcome Processing
          </p>

          <h2 className="mt-2 text-2xl font-bold text-white">
            Due Outcome Queue
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Review the queue before starting a controlled batch. TodayState
            retrieves historical company and benchmark closes, calculates the
            relative result and saves each outcome independently.
          </p>
        </div>

        <div className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.06] px-6 py-4 text-right">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-300">
            Due now
          </p>
          <p className="mt-1 text-4xl font-black text-white">
            {dueOutcomes.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            As of {asOfDate}
          </p>
        </div>
      </div>

      {dueOutcomes.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950/40 p-5">
          <p className="font-semibold text-slate-200">
            The automatic queue is clear.
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Pending outcomes will appear when their measurement dates are
            reached.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-700">
            <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-4 bg-slate-900/80 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              <span>Selection</span>
              <span>Horizon</span>
              <span>Due date</span>
            </div>

            <div className="divide-y divide-slate-800 bg-slate-950/40">
              {dueOutcomes.slice(0, BATCH_LIMIT).map(
                (outcome) => (
                  <div
                    key={`${outcome.selectionId}:${outcome.horizon}`}
                    className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-4 px-5 py-4 text-sm"
                  >
                    <span className="min-w-0 font-semibold text-white">
                      {outcome.companyName}
                      <span className="ml-2 text-slate-500">
                        {outcome.ticker}
                      </span>
                    </span>
                    <span className="text-slate-300">
                      {formatHorizon(outcome.horizon)}
                    </span>
                    <span className="font-mono text-amber-300">
                      {outcome.measurementDate}
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>

          {dueOutcomes.length > BATCH_LIMIT && (
            <p className="mt-3 text-sm text-amber-300">
              This batch will process the oldest {BATCH_LIMIT} outcomes. The
              remaining {dueOutcomes.length - BATCH_LIMIT} will stay queued.
            </p>
          )}

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              void handleProcessDueOutcomes();
            }}
            className="mt-6 min-h-11 rounded-xl border border-violet-400/30 bg-violet-400/10 px-5 py-3 text-xs font-black uppercase tracking-[0.16em] text-violet-300 transition hover:bg-violet-400/20 disabled:cursor-wait disabled:opacity-60"
          >
            {isProcessing
              ? "Processing due outcomes..."
              : `Process ${batchSize} due outcome${
                  batchSize === 1 ? "" : "s"
                }`}
          </button>
        </>
      )}

      {errorMessage && (
        <p className="mt-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {errorMessage}
        </p>
      )}

      {summary && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <h3 className="font-bold text-white">
            Latest processing result
          </h3>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <ResultCount
              label="Completed"
              value={summary.completedCount}
              className="text-emerald-300"
            />
            <ResultCount
              label="Failed"
              value={summary.failedCount}
              className="text-red-300"
            />
            <ResultCount
              label="Skipped"
              value={summary.skippedCount}
              className="text-amber-300"
            />
            <ResultCount
              label="Still due"
              value={summary.remainingDueCount}
              className="text-slate-200"
            />
          </div>

          <div className="mt-5 space-y-3">
            {summary.items.map((item) => (
              <div
                key={`${item.selectionId}:${item.horizon}`}
                className="rounded-xl border border-slate-700 bg-slate-950/40 px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-white">
                    {item.companyName} - {formatHorizon(item.horizon)}
                  </p>
                  <span
                    className={`text-xs font-black uppercase tracking-wider ${
                      item.status === "completed"
                        ? "text-emerald-300"
                        : item.status === "failed"
                          ? "text-red-300"
                          : "text-amber-300"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-400">
                  {item.message}
                </p>

                {item.review && (
                  <p className="mt-2 text-sm font-semibold text-cyan-300">
                    {item.review.status} - relative result {" "}
                    {formatSignedPercentage(
                      item.review.relativeReturn,
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-5 text-xs leading-5 text-slate-500">
        This control completes price-based measurements only. Theme, company
        and macro explanations remain separate analytical evidence.
      </p>
    </section>
  );
}

function ResultCount({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-950/40 p-4">
      <p className="text-xs uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-black ${className}`}>
        {value}
      </p>
    </div>
  );
}
