import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@content/site";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: `Page not found — ${site.name}`,
};

export default function NotFound() {
  return (
    <main className={`container ${styles.notFound}`}>
      <div>
        <p className="eyebrow">404</p>
        <h1>Page not found</h1>
        <p className="lead">That link doesn&apos;t go anywhere.</p>
        <Link className="btn btn-primary" href="/">
          Go to the homepage
        </Link>
      </div>
    </main>
  );
}
