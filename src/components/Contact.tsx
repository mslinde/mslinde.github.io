import { site } from "@content/site";
import styles from "./Contact.module.css";

export default function Contact() {
  const { contact } = site;
  return (
    <section id="contact" className="section">
      <div className={`container ${styles.contact}`}>
        <h2>Contact</h2>
        <p className="lead">{contact.lead}</p>
        <a className="btn btn-primary" href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
        <ul className={styles.socials}>
          {contact.socials.map((s) => (
            <li key={s.label}>
              <a href={s.href} rel="noopener">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
