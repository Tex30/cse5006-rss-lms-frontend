// Horizontal bar chart for ranked categories. Michael Teixeira.
//
// Used for requests per feed, per client and per endpoint. The categories are
// nominal — one endpoint is not "more" than another — so every bar takes the
// same colour. Colouring bars by their own value would spend the only free
// visual channel restating what the bar length already says.
//
// Every bar carries its value at the tip, so the chart never depends on the
// reader estimating a length against an axis.
"use client";

import { useState } from "react";

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** Optional second line under the label, e.g. a last-seen time. */
  meta?: string;
}

interface BarListProps {
  data: BarDatum[];
  /** Word for one unit, used in the hover readout. */
  unit?: string;
  emptyMessage?: string;
}

/** The table twin for a BarList — the same numbers, without the picture. */
export function BarTable({
  data,
  categoryHeading,
  valueHeading = "Requests",
}: {
  data: BarDatum[];
  categoryHeading: string;
  valueHeading?: string;
}) {
  return (
    <>
      <thead>
        <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
          <th scope="col" className="pb-2 pr-3 font-medium">
            {categoryHeading}
          </th>
          <th scope="col" className="pb-2 text-right font-medium">
            {valueHeading}
          </th>
        </tr>
      </thead>
      <tbody>
        {data.map((row) => (
          <tr key={row.key} className="border-b border-border last:border-0">
            <th scope="row" className="py-2 pr-3 text-left font-normal text-foreground">
              {row.label}
            </th>
            <td className="py-2 text-right tabular-nums text-foreground">
              {row.value.toLocaleString("en-AU")}
            </td>
          </tr>
        ))}
      </tbody>
    </>
  );
}

export default function BarList({
  data,
  unit = "requests",
  emptyMessage = "Nothing recorded yet.",
}: BarListProps) {
  const [active, setActive] = useState<string | null>(null);

  if (data.length === 0) {
    return <p className="py-6 text-sm text-muted">{emptyMessage}</p>;
  }

  // Scaled against the largest bar rather than the total, so the smallest
  // category is still visible when one category dominates.
  const max = Math.max(...data.map((row) => row.value), 1);
  const total = data.reduce((sum, row) => sum + row.value, 0);

  return (
    <ul className="space-y-3">
      {data.map((row) => {
        const share = total > 0 ? (row.value / total) * 100 : 0;
        const isActive = active === row.key;

        return (
          <li key={row.key}>
            <div
              tabIndex={0}
              onMouseEnter={() => setActive(row.key)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(row.key)}
              onBlur={() => setActive(null)}
              // The whole row is the hit target, not the 10px bar — a mark you
              // have to land on precisely is a mark nobody hovers.
              className="rounded focus-ring"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm text-foreground" title={row.label}>
                  {row.label}
                </span>
                <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">
                  {row.value.toLocaleString("en-AU")}
                </span>
              </div>

              <div
                className="mt-1.5 h-2.5 w-full overflow-hidden rounded-sm"
                style={{ background: "var(--chart-track)" }}
              >
                <div
                  className="h-full rounded-r-[4px] transition-[width] duration-300"
                  style={{
                    width: `${Math.max((row.value / max) * 100, 1.5)}%`,
                    background: "var(--chart-series)",
                    opacity: isActive ? 0.85 : 1,
                  }}
                />
              </div>

              <p className="mt-1 h-4 text-xs text-muted">
                {isActive
                  ? `${row.value.toLocaleString("en-AU")} ${unit} · ${share.toFixed(1)}% of shown`
                  : (row.meta ?? "")}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
