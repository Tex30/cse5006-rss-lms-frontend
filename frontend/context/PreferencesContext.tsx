// PreferencesContext — theme, feed layout and reduced-motion state. Michael Teixeira.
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

function applyToDocument(prefs: Preferences) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolveTheme(prefs.theme));
  root.setAttribute("data-motion", prefs.reduceMotion ? "reduce" : "full");
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    applyToDocument(prefs);
  }, [prefs, hydrated]);

  useEffect(() => {
    if (prefs.theme !== "system") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyToDocument(prefs);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [prefs]);

  const value: PreferencesContextValue = {
    ...prefs,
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
