import Image from "next/image";
import { site } from "@content/site";
import styles from "./About.module.css";

export default function About() {
  const { about } = site;
  return (
    <section id="about" className="section">
      <div className={`container ${styles.grid}`}>
        <Image
          className={styles.headshot}
          src={about.headshot}
          alt={`Portrait of ${site.name}`}
          width={320}
          height={320}
          loading="eager"
        />
        <div>
          <h2>About</h2>
          {about.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <h3>{about.strengthsHeading}</h3>
          <ul className={styles.strengths}>
            {about.strengths.map((s) => (
              <li key={s.label}>
                <strong>{s.label}:</strong> {s.text}
              </li>
            ))}
          </ul>
          <p>{about.closing}</p>
          <h3>Skills</h3>
          <ul className="tags">
            {about.skills.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
