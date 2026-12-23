import type { Metadata, Viewport } from "next";
import { site } from "@content/site";
import "./globals.css";

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  openGraph: {
    title: site.title,
    description: site.ogDescription,
    type: "website",
    images: ["/assets/img/og-image.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

// Applies the saved theme before first paint so the page doesn't flash the
// wrong colors. With no saved choice, the CSS follows the system setting.
const themeScript = `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme script changes data-theme before React hydrates.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      {/* id="top" is the target of the logo and "Back to top" links. */}
      <body id="top">{children}</body>
    </html>
  );
}
