import About from "@/components/About";
import AgentsSection from "@/components/AgentsSection";
import Causes from "@/components/Causes";
import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import Hero from "@/components/Hero";
import SiteChrome from "@/components/SiteChrome";

export default function Home() {
  return (
    <SiteChrome>
      <Hero />
      <About />
      <AgentsSection />
      <Experience />
      <Causes />
      <Contact />
    </SiteChrome>
  );
}
