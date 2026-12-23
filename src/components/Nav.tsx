"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import headerStyles from "./Header.module.css";
import styles from "./Nav.module.css";

const links = [
  { href: "/#about", label: "About" },
  { href: "/#projects", label: "Projects" },
  { href: "/#agents", label: "Agents" },
  { href: "/#experience", label: "Experience" },
  { href: "/#contact", label: "Contact" },
];

// Links start with "/" so they also work from the agent pages.
// Mobile menu: the button opens it; a link click, Escape or a click outside
// the nav closes it. From 640px up the links show inline and the button hides.
export default function Nav() {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <nav ref={navRef} className={styles.nav} aria-label="Primary">
      <button
        className={`${headerStyles.iconButton} ${styles.toggle}`}
        aria-expanded={open}
        aria-controls="nav-links"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="sr-only">Menu</span>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <ul id="nav-links" className={`${styles.links} ${open ? styles.open : ""}`}>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
