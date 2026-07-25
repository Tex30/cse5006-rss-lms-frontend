// Inline script injected at the top of <body> in the root layout, before React
// hydrates. It reads saved preferences from localStorage (falling back to the
// OS-level color-scheme / reduced-motion settings on a first visit) and stamps
// them onto <html> synchronously — this is what stops a flash of the wrong
// theme on page load, since without it the page would paint once in the
// default light theme and then flicker to dark a moment later.
export const themeInitScript = `
(function () {
  try {
    var STORAGE_KEY = "cse5006:preferences";
    var raw = localStorage.getItem(STORAGE_KEY);
    var prefs = raw ? JSON.parse(raw) : {};

    var theme = prefs.theme || "system";
    var resolvedTheme = theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : theme;

    var reduceMotion = typeof prefs.reduceMotion === "boolean"
      ? prefs.reduceMotion
      : window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    document.documentElement.setAttribute("data-theme", resolvedTheme);
    document.documentElement.setAttribute("data-motion", reduceMotion ? "reduce" : "full");
  } catch (e) {
    // localStorage/matchMedia unavailable (e.g. private browsing) — leave the
    // CSS defaults (light theme, full motion) in place rather than throwing.
  }
})();
`;
