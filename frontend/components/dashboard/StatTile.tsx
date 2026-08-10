// A single headline figure on the dashboard. Michael Teixeira.
//
// Tone carries meaning that the number alone does not: an error rate of 6% and
// a request count of 6 are both "6", and only one of them is a problem. Tone is
// never the only signal though — the label and hint always say what is wrong in
// words, so the meaning survives for anyone who cannot distinguish the colours.

export type Tone = "neutral" | "good" | "warn" | "bad";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "text-foreground",
  good: "text-green-600 dark:text-green-400",
  warn: "text-amber-600 dark:text-amber-400",
  bad: "text-red-600 dark:text-red-400",
};

interface StatTileProps {
  label: string;
  value: string;
  /** Short line under the value explaining what it counts. */
  hint?: string;
  tone?: Tone;
}

export default function StatTile({
  label,
  value,
  hint,
  tone = "neutral",
}: StatTileProps) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${TONE_CLASSES[tone]}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
