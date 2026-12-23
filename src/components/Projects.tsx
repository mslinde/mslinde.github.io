import Image from "next/image";
import { projects } from "@content/projects";
import ProjectCarousel from "./ProjectCarousel";
import styles from "./Projects.module.css";

// The cards render on the server; ProjectCarousel only adds the arrow buttons.
export default function Projects() {
  return (
    <section id="projects" className="section section-alt">
      <div className="container">
        <ProjectCarousel title="Projects">
          {projects.map((p) => (
            <article key={p.image} className={styles.card}>
              <Image src={p.image} alt={p.imageAlt} width={640} height={400} />
              <div className={styles.body}>
                <h3>{p.title}</h3>
                <p>{p.summary}</p>
                <ul className="tags tags-sm">
                  {p.tags.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
                <p className={styles.links}>
                  {p.links.map((l) => (
                    <a key={l.label} href={l.href}>
                      {l.label}
                    </a>
                  ))}
                </p>
              </div>
            </article>
          ))}
        </ProjectCarousel>
      </div>
    </section>
  );
}
