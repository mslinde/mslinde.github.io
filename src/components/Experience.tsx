import { experience } from "@content/experience";
import styles from "./Experience.module.css";

export default function Experience() {
  return (
    <section id="experience" className="section">
      <div className="container">
        <h2>Experience</h2>
        <ol className={styles.timeline}>
          {experience.map((item, i) => (
            <li key={i}>
              <p className={styles.when}>{item.when}</p>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
