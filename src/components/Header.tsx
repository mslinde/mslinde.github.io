import Link from "next/link";
import { site } from "@content/site";
import Nav from "./Nav";
import ThemeToggle from "./ThemeToggle";
import styles from "./Header.module.css";

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link className={styles.logo} href="/#top" aria-label="Home">
          {site.initials}
        </Link>
        <Nav />
        <ThemeToggle />
      </div>
    </header>
  );
}
