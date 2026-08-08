// theme-script — inline no-flash theme/motion init, run before hydration. Michael Teixeira.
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
  } catch (e) {}
})();
`;
