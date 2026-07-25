import type { ReactNode } from "react";

/**
 * Built on the native <details>/<summary> elements rather than a hand-rolled
 * accordion: keyboard toggling, screen-reader open/closed state, and search
 * engine visibility all come for free from the browser, which is one less
 * place for an accessibility bug to hide.
 */
export default function HideShowSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-lg border border-border bg-surface p-4"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between rounded font-medium text-foreground focus-ring">
        {title}
        <span
          aria-hidden="true"
          className="ml-2 transition-transform duration-200 group-open:rotate-180"
        >
          ⌄
        </span>
      </summary>
      <div className="mt-3 text-sm leading-relaxed text-muted">{children}</div>
    </details>
  );
}
