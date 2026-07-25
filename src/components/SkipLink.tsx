/**
 * Standard "skip to content" link — invisible until keyboard-focused, then
 * jumps straight past the header/nav to <main>. Lets keyboard and
 * screen-reader users bypass the navigation on every single page load.
 */
export default function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-foreground"
    >
      Skip to main content
    </a>
  );
}
