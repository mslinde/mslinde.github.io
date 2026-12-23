"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ProjectCarousel.module.css";

// A native horizontal scroll-snap track. Without JS it scrolls with a thin
// scrollbar. Once hydrated, the scrollbar hides and the arrow buttons appear,
// but only when the cards overflow. Each click pages one view (clientWidth
// plus the grid gap).
export default function ProjectCarousel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);
  const [state, setState] = useState({ overflow: false, atStart: true, atEnd: false });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      setState({
        overflow: track.scrollWidth > track.clientWidth + 1,
        atStart: track.scrollLeft <= 1,
        atEnd: track.scrollLeft + track.clientWidth >= track.scrollWidth - 1,
      });
    };
    setEnhanced(true);
    update();
    track.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(track);
    return () => {
      track.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const page = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: dir * (track.clientWidth + gap), behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <div className={enhanced ? styles.enhanced : undefined}>
      <div className={styles.head}>
        <h2>{title}</h2>
        <div className={styles.controls}>
          <button
            className={styles.btn}
            type="button"
            aria-label="Previous projects"
            hidden={!state.overflow}
            disabled={state.atStart}
            onClick={() => page(-1)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            className={styles.btn}
            type="button"
            aria-label="Next projects"
            hidden={!state.overflow}
            disabled={state.atEnd}
            onClick={() => page(1)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
      <div ref={trackRef} className={styles.cards} role="region" aria-label={title} tabIndex={0}>
        {children}
      </div>
    </div>
  );
}
