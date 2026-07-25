"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/context/PreferencesContext";
import { SunIcon, MoonIcon, KebabIcon } from "@/components/icons";

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/feeds", label: "Feeds" },
];

const SECONDARY_LINKS = [
  { href: "/about", label: "About" },
  { href: "/settings", label: "Settings" },
];

/**
 * Two menus, deliberately: PRIMARY_LINKS (Home/Feeds) stay visible as plain
 * links on desktop since they're used constantly; SECONDARY_LINKS
 * (About/Settings) live behind a kebab menu since they're used rarely and
 * shouldn't compete for space in the bar. On small screens everything
 * collapses into the single hamburger menu instead, since there's no room
 * for two separate affordances.
 */
export default function NavBar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [kebabOpen, setKebabOpen] = useState(false);
  const kebabRef = useRef<HTMLDivElement>(null);

  // Close both menus whenever the route changes (e.g. right after a link
  // click). Adjusted during render rather than in an Effect — this is the
  // React-recommended pattern for "reset state when a prop changes"
  // (see react.dev/learn/you-might-not-need-an-effect), and avoids the
  // extra render an Effect-based reset would otherwise cause.
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setKebabOpen(false);
  }

  // Close the kebab dropdown on outside click or Escape — keeps it from
  // trapping keyboard/mouse focus once the user has moved on.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (kebabRef.current && !kebabRef.current.contains(e.target as Node)) {
        setKebabOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setKebabOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const toggleTheme = () =>
    setTheme(resolvedTheme === "dark" ? "light" : "dark");

  const linkClasses = (href: string) =>
    `rounded-md px-3 py-2 text-sm font-medium focus-ring ${
      isActive(href)
        ? "bg-accent-soft text-accent"
        : "text-muted hover:text-foreground"
    }`;

  return (
    <nav aria-label="Primary" className="relative border-b border-border bg-surface">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="rounded font-semibold tracking-tight text-foreground focus-ring">
          RSS<span className="text-accent">Hub</span>
        </Link>

        {/* Desktop-only primary links */}
        <div className="hidden items-center gap-1 md:flex">
          {PRIMARY_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={linkClasses(l.href)}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
            className="rounded-md p-2 text-muted hover:text-foreground focus-ring"
          >
            {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>

          {/* Kebab menu: compact access to About/Settings, desktop only —
              on mobile these links move into the hamburger panel instead. */}
          <div className="relative hidden md:block" ref={kebabRef}>
            <button
              type="button"
              onClick={() => setKebabOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={kebabOpen}
              aria-label="More navigation options"
              className="rounded-md p-2 text-muted hover:text-foreground focus-ring"
            >
              <KebabIcon />
            </button>
            {kebabOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-40 rounded-lg border border-border bg-surface p-1 shadow-lg"
              >
                {SECONDARY_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    role="menuitem"
                    href={l.href}
                    className="block rounded-md px-3 py-2 text-sm text-foreground hover:bg-accent-soft"
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Hamburger: collapses the whole nav on small screens. The three
              bars animate into an X via CSS transforms on mobileOpen. */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label="Toggle navigation menu"
            className="flex flex-col justify-center gap-1.5 rounded-md p-2 focus-ring md:hidden"
          >
            <span
              className={`block h-0.5 w-5 bg-foreground transition-transform duration-200 ${
                mobileOpen ? "translate-y-2 rotate-45" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-5 bg-foreground transition-opacity duration-200 ${
                mobileOpen ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`block h-0.5 w-5 bg-foreground transition-transform duration-200 ${
                mobileOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Mobile panel: primary + secondary links together, since there's no
          room for a separate kebab menu at this width. */}
      <div
        id="mobile-menu"
        className={`overflow-hidden transition-all duration-200 md:hidden ${
          mobileOpen ? "max-h-80" : "max-h-0"
        }`}
      >
        <div className="flex flex-col gap-1 border-t border-border px-4 py-3">
          {[...PRIMARY_LINKS, ...SECONDARY_LINKS].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={linkClasses(l.href)}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
