import type { ReactNode } from "react";
import Footer from "./Footer";
import Header from "./Header";

// Skip link, header, <main> and footer shared by every page except the 404.
export default function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
