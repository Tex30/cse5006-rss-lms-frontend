// Settings page — theme, feed layout and reduced-motion controls. Michael Teixeira.
"use client";

import Breadcrumbs from "@/components/Breadcrumbs";
import { usePreferences, type Theme, type FeedLayout } from "@/context/PreferencesContext";

const THEME_OPTIONS: Theme[] = ["light", "dark", "system"];
const LAYOUT_OPTIONS: FeedLayout[] = ["card", "list"];

export default function SettingsPage() {
  const {
    theme,
    setTheme,
    feedLayout,
    setFeedLayout,
    reduceMotion,
    setReduceMotion,
    resetPreferences,
  } = usePreferences();

  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="mt-2 text-muted">
          Preferences are saved to your browser&apos;s local storage and
          persist across visits.
        </p>

        <fieldset className="mt-8 rounded-lg border border-border bg-surface p-5">
          <legend className="px-1 text-sm font-semibold text-foreground">Theme</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {THEME_OPTIONS.map((opt) => (
              <label
                key={opt}
                className={`cursor-pointer rounded-md border px-4 py-2 text-sm font-medium capitalize focus-within:ring-2 focus-within:ring-accent ${
                  theme === opt
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:text-foreground"
                }`}
              >
                <input
                  type="radio"
                  name="theme"
                  value={opt}
                  checked={theme === opt}
                  onChange={() => setTheme(opt)}
                  className="sr-only"
                />
                {opt}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-4 rounded-lg border border-border bg-surface p-5">
          <legend className="px-1 text-sm font-semibold text-foreground">Feed layout</legend>
          <p className="mt-1 text-xs text-muted">
            Controls how the Feeds page arranges posts.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {LAYOUT_OPTIONS.map((opt) => (
              <label
                key={opt}
                className={`cursor-pointer rounded-md border px-4 py-2 text-sm font-medium capitalize focus-within:ring-2 focus-within:ring-accent ${
                  feedLayout === opt
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:text-foreground"
                }`}
              >
                <input
                  type="radio"
                  name="feedLayout"
                  value={opt}
                  checked={feedLayout === opt}
                  onChange={() => setFeedLayout(opt)}
                  className="sr-only"
                />
                {opt}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-4 rounded-lg border border-border bg-surface p-5">
          <legend className="px-1 text-sm font-semibold text-foreground">Accessibility</legend>
          <label className="mt-2 flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={reduceMotion}
              onChange={(e) => setReduceMotion(e.target.checked)}
              className="h-4 w-4 rounded border-border text-accent focus-ring"
            />
            Reduce motion (disables menu/theme animations)
          </label>
        </fieldset>

        <button
          type="button"
          onClick={resetPreferences}
          className="mt-6 rounded-md border border-border px-4 py-2 text-sm font-medium text-muted hover:text-foreground focus-ring"
        >
          Reset to defaults
        </button>
      </div>
    </>
  );
}
