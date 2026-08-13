// Operational alerts. Michael Teixeira.
//
// Severity is carried three ways — an icon, the word itself, and a colour — so
// the reader never has to distinguish red from amber to know how bad something
// is. Colour alone would exclude anyone who cannot separate those hues, and
// this is exactly the kind of panel where that matters.
"use client";

import type { Alert, AlertSeverity } from "@/lib/metrics";

const SEVERITY: Record<
  AlertSeverity,
  { label: string; symbol: string; color: string; border: string }
> = {
  error: {
    label: "Error",
    symbol: "!",
    color: "var(--chart-error)",
    border: "border-l-[3px]",
  },
  warning: {
    label: "Warning",
    symbol: "!",
    color: "var(--chart-warning)",
    border: "border-l-[3px]",
  },
  info: {
    label: "Healthy",
    symbol: "✓",
    color: "var(--chart-good)",
    border: "border-l-[3px]",
  },
};

export default function AlertsPanel({ alerts }: { alerts: Alert[] }) {
  return (
    <section className="rounded-lg border border-border bg-surface p-5">
      <h2 className="font-semibold text-foreground">Alerts</h2>
      <p className="mt-0.5 text-xs text-muted">
        Conditions evaluated when the dashboard loads, not stored — an alert
        that has cleared should stop being shown.
      </p>

      <ul className="mt-4 space-y-2">
        {alerts.map((alert) => {
          const severity = SEVERITY[alert.severity];
          return (
            <li
              key={alert.id}
              className={`rounded-md bg-background p-3 ${severity.border}`}
              style={{ borderLeftColor: severity.color }}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: severity.color }}
                >
                  {severity.symbol}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {severity.label}
                </span>
                <span className="text-sm font-medium text-foreground">
                  {alert.title}
                </span>
              </div>
              <p className="mt-1 pl-6 text-sm text-muted">{alert.detail}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
