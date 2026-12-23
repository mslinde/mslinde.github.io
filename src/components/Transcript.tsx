"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { TranscriptState, ToolStep } from "@/lib/transcript";
import styles from "./Transcript.module.css";

function hostAndPath(url: string): string {
  try {
    const u = new URL(url);
    return (u.host + u.pathname).replace(/\/$/, "");
  } catch {
    return url;
  }
}

function Step({ step }: { step: ToolStep }) {
  const label =
    step.tool === "web_search" ? (
      <>Searched the web for <q>{step.detail}</q></>
    ) : step.tool === "web_fetch" ? (
      <>
        Read{" "}
        <a href={step.detail} target="_blank" rel="noopener noreferrer nofollow">
          {hostAndPath(step.detail)}
        </a>
      </>
    ) : (
      <>Used {step.tool}</>
    );
  const status =
    step.status === "running" ? "working" : step.status === "failed" ? "didn't work" : "done";
  return (
    <li className={`${styles.step} ${styles[step.status]}`}>
      <span className={styles.dot} aria-hidden="true" />
      <div>
        <p className={styles.stepLabel}>
          {label}
          <span className="sr-only"> ({status})</span>
          {step.status === "failed" && <span className={styles.note}> (didn&apos;t work)</span>}
        </p>
        {step.sources && (
          <ul className={styles.sources}>
            {step.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer nofollow">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

const doneText: Record<string, string> = {
  end_turn: "",
  budget_reached: "The run hit its spending cap, so the agent stopped early.",
  retries_exhausted: "The agent ran into repeated errors and stopped.",
  terminated: "The run ended.",
};

// Renders an agent run: tool steps as a timeline, the agent's text as
// Markdown, then status and cost. Used for live runs and recorded replays.
export default function Transcript({ state, live }: { state: TranscriptState; live: boolean }) {
  const steps = state.items.filter((it): it is ToolStep => it.kind === "tool");
  const texts = state.items.filter((it) => it.kind === "text");
  const working = live && !state.done;

  return (
    <div className={styles.transcript}>
      {steps.length > 0 && (
        <ol className={styles.steps} aria-label="What the agent did">
          {steps.map((s) => (
            <Step key={s.id} step={s} />
          ))}
        </ol>
      )}

      <p className={styles.status} aria-live="polite">
        {working
          ? state.thinking
            ? "Thinking…"
            : texts.some((t) => !t.final)
              ? "Writing…"
              : "Working…"
          : ""}
      </p>

      {texts.map((t) => (
        <div key={t.id} className={styles.answer} aria-busy={!t.final}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                  {children}
                </a>
              ),
            }}
          >
            {t.text}
          </ReactMarkdown>
        </div>
      ))}

      {state.errors.map((e, i) => (
        <p key={i} className={styles.error}>
          {e}
        </p>
      ))}
      {state.done && doneText[state.done] && <p className={styles.error}>{doneText[state.done]}</p>}
      {state.done && state.costCents !== undefined && (
        <p className={styles.cost}>This run cost ${(state.costCents / 100).toFixed(2)}.</p>
      )}
    </div>
  );
}
