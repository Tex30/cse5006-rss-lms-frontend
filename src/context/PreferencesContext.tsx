"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Theme = "light" | "dark" | "system";
export type FeedLayout = "card" | "list";

interface Preferences {
  theme: Theme;
  feedLayout: FeedLayout;
  reduceMotion: boolean;
}

const STORAGE_KEY = "cse5006:preferences";

const DEFAULT_PREFS: Preferences = {
  theme: "system",
  feedLayout: "card",
  reduceMotion: false,
};

interface PreferencesContextValue extends Preferences {
  /** "system" resolved to the actual light/dark value currently applied. */
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme) => void;
  setFeedLayout: (layout: FeedLayout) => void;
  setReduceMotion: (value: boolean) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined
);

function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/** Applies the current preferences to <html> so CSS (theme + reduced-motion) picks them up. */
function applyToDocument(prefs: Preferences) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolveTheme(prefs.theme));
  root.setAttribute("data-motion", prefs.reduceMotion ? "reduce" : "full");
}

/**
 * Centralises every user-facing preference (theme, feed layout, reduced
 * motion) behind one Context so any page/component can read or update them
 * without prop-drilling. Values are persisted to localStorage and re-applied
 * to <html> on every change; the matching inline script in the root layout
 * (see lib/theme-script.ts) applies the saved value before first paint so
 * there's no flash of the wrong theme.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  // Pick up whatever the no-flash inline script already read from localStorage.
  // This is a genuine one-time synchronisation with an external system
  // (localStorage isn't available during server rendering), which is exactly
  // what Effects are for — unlike a plain prop/state-derived reset, it can't
  // be done during render.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- initial read from localStorage, not a render-derivable value
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {
      // Ignore — falls back to defaults if storage is unavailable/corrupt.
    }
    setHydrated(true);
  }, []);

  // Persist + re-apply on every change, but only once the initial read above
  // has happened (otherwise this would overwrite storage with defaults first).
  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    applyToDocument(prefs);
  }, [prefs, hydrated]);

  // If the user picked "system", keep tracking OS-level theme changes live.
  useEffect(() => {
    if (prefs.theme !== "system") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyToDocument(prefs);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [prefs]);

  const value: PreferencesContextValue = {
    ...prefs,
    // Match the server's unconditional "light" default (it has no `window`
    // to check the OS preference against) until after mount. Resolving
    // "system" via matchMedia on the client's very first render — before
    // this component has mounted — would disagree with what the server sent
    // and trigger a hydration mismatch on the theme-toggle icon/aria-label.
    // The real value takes over one render later, once `hydrated` flips.
    resolvedTheme: hydrated ? resolveTheme(prefs.theme) : "light",
    setTheme: (theme) => setPrefs((p) => ({ ...p, theme })),
    setFeedLayout: (feedLayout) => setPrefs((p) => ({ ...p, feedLayout })),
    setReduceMotion: (reduceMotion) => setPrefs((p) => ({ ...p, reduceMotion })),
    resetPreferences: () => setPrefs(DEFAULT_PREFS),
  };

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return ctx;
}
