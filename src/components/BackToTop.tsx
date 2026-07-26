// BackToTop — floating button that scrolls back to the top of the page. Michael Teixeira.
"use client";

import { useEffect, useState } from "react";
import { usePreferences } from "@/context/PreferencesContext";
import { ArrowUpIcon } from "@/components/icons";

export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const { reduceMotion } = usePreferences();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() =>
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })
      }
      aria-label="Back to top"
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-6 right-6 z-50 rounded-full border border-border bg-surface p-3 text-muted shadow-lg transition-opacity duration-200 hover:text-foreground focus-ring ${
        visible ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <ArrowUpIcon />
    </button>
  );
}
