// Registry of the agents shown on the site. The agents themselves are
// defined in agents/<name>/agent.md and synced to Anthropic with `ant apply`.
//
// To add an agent: add agents/<name>/agent.md (and an environment in
// environments/), run `ant apply`, record a
// replay (scripts/record-replay.ts), then add an entry here.

export type AgentInfo = {
  slug: string;
  name: string;
  /** One sentence for the home-page card. */
  blurb: string;
  /** Paragraphs for the agent's own page. */
  about: string[];
  model: string;
  tools: string[];
  guardrails: string[];
  examplePrompts: string[];
  /** Keys in claude-lock.json (written by `ant apply`) for the agent and
   *  the environment its sessions run in. */
  lock: { agent: string; environment: string };
  /** Recorded runs in content/replays/, newest first. */
  replays: string[];
  /** Spending cap for one live run, in US cents. */
  maxCostCents: number;
};

export const agents: AgentInfo[] = [
  {
    slug: "research",
    name: "Research agent",
    blurb:
      "Searches the web on a topic you give it and writes a short brief with inline citations.",
    about: [
      "Give it a topic or a question. It searches the web, reads the most useful sources, and writes a brief of about 300 words that cites each claim.",
      "It works in a single turn: one prompt in, one cited brief out.",
    ],
    model: "Claude Opus 5.5",
    tools: ["Web search", "Web fetch"],
    guardrails: [
      "It can't run code or read and write files: those tools are switched off.",
      "Each live run has a $1.00 spending cap.",
      "Live runs need an invite and are rate-limited.",
    ],
    examplePrompts: [
      "What are the trade-offs between server-sent events and WebSockets for streaming updates?",
      "Summarize the current state of solid-state battery research.",
    ],
    lock: {
      agent: "./agents/research/agent.md",
      environment: "./environments/research.yaml",
    },
    replays: ["research-1"],
    maxCostCents: 100,
  },
  {
    slug: "hello",
    name: "Hello agent",
    blurb:
      "The simplest possible agent: it proves that a session starts, a prompt goes in and the reply streams back.",
    about: [
      "This agent has no tools. It exists to show the plumbing end to end: the site starts a session, sends your prompt, and streams the agent's reply back to this page as it's written.",
    ],
    model: "Claude Opus 5.5",
    tools: [],
    guardrails: [
      "It has no tools, so it can't search, browse or run code.",
      "Each live run has a $0.25 spending cap.",
      "Live runs need an invite and are rate-limited.",
    ],
    examplePrompts: ["Say hello and tell me what you can do."],
    lock: {
      agent: "./agents/hello/agent.md",
      environment: "./environments/hello.yaml",
    },
    replays: ["hello-1"],
    maxCostCents: 25,
  },
];

export function getAgent(slug: string): AgentInfo | undefined {
  return agents.find((a) => a.slug === slug);
}
