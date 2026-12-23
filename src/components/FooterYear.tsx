"use client";

import { useEffect, useRef } from "react";

// The prerendered page can't contain "now", so it ships a fixed year and the
// browser swaps in the current one after hydration.
const FALLBACK_YEAR = 2026;

export default function FooterYear() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.textContent = String(new Date().getFullYear());
  }, []);
  return <span ref={ref}>{FALLBACK_YEAR}</span>;
}
