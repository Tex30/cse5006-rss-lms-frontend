// Wrapper giving every chart a title, an optional legend and a table twin.
// Michael Teixeira.
//
// The table matters more than it looks. A chart encodes values as lengths and
// colours, which excludes anyone using a screen reader and anyone who cannot
// separate the hues. Every chart here can be switched to the same numbers as a
// table, so no value is reachable only by looking at a picture.
"use client";

import { useId, useState } from "react";

export interface LegendEntry {
  label: string;
  /** CSS colour for the swatch — a custom property, never a raw hex. */
  color: string;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  /** Shown whenever there are two or more series. One series needs no legend. */
  legend?: LegendEntry[];
  /** The table twin: a <thead>/<tbody> pair supplied by the caller. */
  table: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export default function ChartCard({
  title,
  subtitle,
  legend,
  table,
  children,
  className = "",
}: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();

  return (
    <section
      className={`rounded-lg border border-border bg-surface p-5 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => setShowTable((shown) => !shown)}
          aria-expanded={showTable}
          aria-controls={tableId}
          className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-accent-soft focus-ring"
        >
          {showTable ? "Show chart" : "Show table"}
        </button>
      </div>

      {legend && legend.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {legend.map((entry) => (
            <li key={entry.label} className="flex items-center gap-1.5 text-xs text-muted">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: entry.color }}
              />
              {entry.label}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        {showTable ? (
          <div id={tableId} className="overflow-x-auto">
            <table className="w-full text-sm">{table}</table>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
