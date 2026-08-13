// Requests per hour over the last 24 hours, split by outcome. Michael Teixeira.
//
// A stacked column rather than two lines on one plot: successful and failed
// requests add up to the total, and two series on two scales would invent a
// relationship that isn't in the data.
//
// Failed requests are a state, not just another category, so they wear the
// reserved error colour rather than a second series colour — and they are
// always named in the legend and tooltip, never identified by colour alone.
"use client";

import { useState } from "react";

export interface HourBucket {
  hour: string;
  count: number;
  errors: number;
}

const PLOT_HEIGHT = 160;

/**
 * Errors are usually a rounding error against total volume — a single failure
 * in an hour of 200 requests is a third of a pixel and would vanish. Non-zero
 * error segments are drawn at this minimum instead, so "something failed here"
 * stays visible. The exact counts are in the tooltip and the table view.
 */
const MIN_VISIBLE_PX = 3;

/** Rounds an axis maximum up to a readable number (10, 50, 200, 1,000…). */
function niceMax(value: number): number {
  if (value <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  // A fine-grained ladder: with only 1/2/2.5/5 a peak of 263 rounds to 500 and
  // half the plot is empty air.
  for (const step of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    const candidate = step * magnitude;
    if (candidate >= value) return candidate;
  }
  return 10 * magnitude;
}

function formatHour(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-AU", {
    hour: "numeric",
    hour12: true,
  });
}

export default function HourlyRequestsChart({ data }: { data: HourBucket[] }) {
  const [active, setActive] = useState<number | null>(null);

  if (data.length === 0) {
    return <p className="py-6 text-sm text-muted">No traffic recorded yet.</p>;
  }

  const peak = Math.max(...data.map((bucket) => bucket.count));
  const axisMax = niceMax(peak);
  const peakIndex = data.findIndex((bucket) => bucket.count === peak);
  const ticks = [axisMax, axisMax / 2, 0];

  return (
    <div>
      <div className="flex gap-2">
        {/* Y axis. Ticks carry the values that are not directly labelled. */}
        <div
          className="flex w-10 shrink-0 flex-col justify-between text-right text-[10px] tabular-nums text-muted"
          style={{ height: PLOT_HEIGHT }}
          aria-hidden="true"
        >
          {ticks.map((tick) => (
            <span key={tick}>{tick.toLocaleString("en-AU")}</span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          {/* Hairline gridlines, solid and one step off the surface so they
              sit behind the data rather than competing with it. */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between"
            style={{ height: PLOT_HEIGHT }}
            aria-hidden="true"
          >
            {ticks.map((tick) => (
              <div
                key={tick}
                className="h-px w-full"
                style={{ background: "var(--chart-grid)" }}
              />
            ))}
          </div>

          <div className="flex items-end gap-px" style={{ height: PLOT_HEIGHT }}>
            {data.map((bucket, index) => {
              const totalPx = (bucket.count / axisMax) * PLOT_HEIGHT;
              const errorPx =
                bucket.errors > 0
                  ? Math.max((bucket.errors / axisMax) * PLOT_HEIGHT, MIN_VISIBLE_PX)
                  : 0;
              const successPx = Math.max(totalPx - errorPx, 0);
              const isActive = active === index;

              return (
                <div
                  key={bucket.hour}
                  tabIndex={0}
                  onMouseEnter={() => setActive(index)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  // A plain div has no role, and ARIA forbids naming an
                  // unnamed generic element — Lighthouse flagged this as
                  // aria-prohibited-attr. role="img" is the honest description
                  // of a column: a graphic that stands in for a value, and a
                  // role that legitimately accepts a label.
                  role="img"
                  aria-label={`${formatHour(bucket.hour)}: ${bucket.count} requests, ${bucket.errors} failed`}
                  // The full-height container is the hit target, so the pointer
                  // only has to be over the hour, not over the painted column.
                  className="flex h-full flex-1 cursor-default flex-col justify-end rounded-sm focus-ring"
                >
                  <div className="flex flex-col items-center justify-end gap-[2px] self-center w-full max-w-[24px]">
                    {errorPx > 0 && (
                      <div
                        className="w-full rounded-t-[4px]"
                        style={{
                          height: errorPx,
                          background: "var(--chart-error)",
                          opacity: isActive ? 0.85 : 1,
                        }}
                      />
                    )}
                    <div
                      className={errorPx > 0 ? "w-full" : "w-full rounded-t-[4px]"}
                      style={{
                        height: successPx,
                        background: "var(--chart-series)",
                        opacity: isActive ? 0.85 : 1,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* One direct label, on the busiest hour. A number above every column
              would be unreadable and would go unread. */}
          {peak > 0 && (
            <p
              className="pointer-events-none absolute -top-4 text-[10px] font-medium tabular-nums text-muted"
              style={{
                left: `${((peakIndex + 0.5) / data.length) * 100}%`,
                transform: "translateX(-50%)",
              }}
            >
              {peak.toLocaleString("en-AU")}
            </p>
          )}

          <div className="mt-2 flex justify-between text-[10px] text-muted">
            <span>{formatHour(data[0].hour)}</span>
            <span>{formatHour(data[Math.floor(data.length / 2)].hour)}</span>
            <span>Now</span>
          </div>
        </div>
      </div>

      {/* The readout sits below the plot in normal flow rather than floating
          over it, so it never covers the columns it describes and needs no
          collision handling near the edges. */}
      <p className="mt-2 min-h-5 text-xs text-muted" aria-live="polite">
        {active === null ? (
          "Hover or tab through the columns for hourly figures."
        ) : (
          <>
            <span className="font-medium text-foreground">
              {formatHour(data[active].hour)}
            </span>{" "}
            — {data[active].count.toLocaleString("en-AU")} requests,{" "}
            {data[active].errors} failed
          </>
        )}
      </p>
    </div>
  );
}
