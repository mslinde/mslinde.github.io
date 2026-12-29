import Link from "next/link";
import { agents } from "@/lib/agents";
import styles from "./AgentsSection.module.css";

export default function AgentsSection() {
  return (
    <section id="agents" className="section section-alt">
      <div className="container">
        <h2>Agents I&apos;ve built</h2>
        <p className="lead">
          Claude agents you can watch work. Each page shows how the agent is
          built and a recorded run; invited visitors can also run it live.
        </p>
        <ul className={styles.grid}>
          {agents.map((a) => (
            <li key={a.slug} className={styles.card}>
              <h3>{a.name}</h3>
              <p>{a.blurb}</p>
              <ul className="tags tags-sm">
                {(a.tools.length ? a.tools : ["No tools"]).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <Link className={styles.link} href={`/agents/${a.slug}`}>
                See it work<span aria-hidden="true"> →</span>
                <span className="sr-only">: {a.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
