import { causes } from "@content/causes";
import styles from "./Causes.module.css";

export default function Causes() {
  return (
    <section id="causes" className="section section-alt">
      <div className="container">
        <h2>Causes</h2>
        <p className="lead">Nonprofit and service groups I volunteer with.</p>
        <ul className={styles.grid}>
          {causes.map((c) => (
            <li key={c.href} className={styles.card}>
              <h3>{c.name}</h3>
              <p>{c.detail}</p>
              <a className={styles.link} href={c.href} rel="noopener">
                {c.linkLabel}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
