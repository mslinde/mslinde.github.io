import { site } from "@content/site";
import FooterYear from "./FooterYear";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p>
          © <FooterYear /> {site.name}
        </p>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
