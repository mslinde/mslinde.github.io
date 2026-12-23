import About from "@/components/About";
import AgentsSection from "@/components/AgentsSection";
import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import SiteChrome from "@/components/SiteChrome";

export default function Home() {
  return (
    <SiteChrome>
      <Hero />
      <About />
      <Projects />
      <AgentsSection />
      <Experience />
      <Contact />
    </SiteChrome>
  );
}
