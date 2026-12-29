import { site } from "@content/site";
import styles from "./Hero.module.css";

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className="container">
        <h1>{site.name}</h1>
        <p className={styles.tagline}>{site.hero.tagline}</p>
        <p className={styles.location}>{site.hero.location}</p>
        <p className="lead">{site.hero.lead}</p>
        <div className={styles.ctaRow}>
          <a className="btn btn-primary" href="#agents">View work</a>
          <a className="btn btn-ghost" href="#contact">Contact</a>
        </div>
      </div>
    </section>
  );
}
