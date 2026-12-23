"use client";

import { useLayoutEffect } from "react";
import headerStyles from "./Header.module.css";
import styles from "./ThemeToggle.module.css";

// Follows the system setting until the visitor picks a theme, which is saved
// in localStorage.theme and set as data-theme on <html>. The inline script in
// layout.tsx applies a saved choice before first paint.
export default function ThemeToggle() {
  // In development, React's Strict Mode remount clears attributes it doesn't
  // manage on <html>, so re-apply the saved theme. A no-op in production.
  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved) document.documentElement.dataset.theme = saved;
    } catch {}
  }, []);

  const toggle = () => {
    const root = document.documentElement;
    const current =
      root.dataset.theme ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  return (
    <button
      className={headerStyles.iconButton}
      type="button"
      aria-label="Toggle dark mode"
      onClick={toggle}
    >
      <svg className={styles.moon} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="currentColor" />
      </svg>
      <svg className={styles.sun} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        <path
          d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
