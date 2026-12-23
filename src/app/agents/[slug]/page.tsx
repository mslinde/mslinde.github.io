import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { site } from "@content/site";
import LiveRun, { LiveRunFallback } from "@/components/LiveRun";
import Replay from "@/components/Replay";
import SiteChrome from "@/components/SiteChrome";
import { agents, getAgent } from "@/lib/agents";
import styles from "./page.module.css";

export function generateStaticParams() {
  return agents.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/agents/[slug]">): Promise<Metadata> {
  const agent = getAgent((await params).slug);
  if (!agent) return {};
  return {
    title: `${agent.name} — ${site.name}`,
    description: agent.blurb,
  };
}

export default async function AgentPage({ params }: PageProps<"/agents/[slug]">) {
  const agent = getAgent((await params).slug);
  if (!agent) notFound();

  return (
    <SiteChrome>
      <article className={`container ${styles.page}`}>
        <Link className={styles.back} href="/#agents">
          <span aria-hidden="true">← </span>All agents
        </Link>
        <p className="eyebrow">Agent</p>
        <h1 className={styles.title}>{agent.name}</h1>
        {agent.about.map((p, i) => (
          <p key={i} className="lead">
            {p}
          </p>
        ))}

        <section className={styles.part} aria-labelledby="built">
          <h2 id="built">How it&apos;s built</h2>
          <dl className={styles.facts}>
            <dt>Model</dt>
            <dd>{agent.model}</dd>
            <dt>Tools</dt>
            <dd>{agent.tools.length ? agent.tools.join(", ") : "None"}</dd>
            <dt>Guardrails</dt>
            <dd>
              <ul>
                {agent.guardrails.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </dd>
          </dl>
        </section>

        <section className={styles.part} aria-labelledby="replay">
          <h2 id="replay">Watch a recorded run</h2>
          <Replay agent={agent} />
        </section>

        <section className={styles.part} aria-labelledby="live">
          <h2 id="live">Run it live</h2>
          <Suspense fallback={<LiveRunFallback />}>
            <LiveRun agent={agent} />
          </Suspense>
        </section>
      </article>
    </SiteChrome>
  );
}
