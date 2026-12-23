"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { emptyTranscript, reduceTranscript, type TranscriptEvent } from "@/lib/transcript";
import Transcript from "./Transcript";
import styles from "./RunForm.module.css";

const MAX_PROMPT_CHARS = 500;

type Phase = "idle" | "starting" | "running" | "finished";

// The "Run it live" form: starts a session, then follows its events over
// server-sent events until the run ends. EventSource reconnects on its own
// if the connection drops; the server replays history, so nothing is lost.
export default function RunForm({
  slug,
  examples,
  capCents,
}: {
  slug: string;
  examples: string[];
  capCents: number;
}) {
  const [prompt, setPrompt] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, dispatch] = useReducer(
    (s: typeof emptyTranscript, a: TranscriptEvent | "reset") =>
      a === "reset" ? emptyTranscript : reduceTranscript(s, a),
    emptyTranscript,
  );
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => () => sourceRef.current?.close(), []);

  const follow = (sessionId: string) => {
    const es = new EventSource(`/api/sessions/${sessionId}/stream`);
    sourceRef.current = es;
    es.onmessage = (msg) => {
      const ev = JSON.parse(msg.data) as TranscriptEvent;
      dispatch(ev);
      if (ev.type === "done") {
        es.close();
        setPhase("finished");
      }
    };
    es.onerror = () => {
      // CONNECTING means the browser is retrying; CLOSED means it gave up.
      if (es.readyState === EventSource.CLOSED) {
        setError("Lost the connection to the run.");
        setPhase("finished");
      }
    };
  };

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    setError(null);
    dispatch("reset");
    setPhase("starting");
    try {
      const res = await fetch(`/api/agents/${slug}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.sessionId !== "string") {
        throw new Error(data.error ?? "Couldn't start the agent.");
      }
      setPhase("running");
      follow(data.sessionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start the agent.");
      setPhase("idle");
    }
  };

  const busy = phase === "starting" || phase === "running";

  return (
    <div className={styles.wrap}>
      <form className={styles.form} onSubmit={start}>
        <label htmlFor={`prompt-${slug}`} className={styles.label}>
          Your prompt
        </label>
        <textarea
          id={`prompt-${slug}`}
          className={styles.input}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          maxLength={MAX_PROMPT_CHARS}
          rows={3}
          required
          disabled={busy}
        />
        {examples.length > 0 && (
          <div className={styles.examples}>
            <span className={styles.examplesLabel}>Try:</span>
            {examples.map((ex) => (
              <button key={ex} type="button" className={styles.example} onClick={() => setPrompt(ex)} disabled={busy}>
                {ex}
              </button>
            ))}
          </div>
        )}
        <div className={styles.actions}>
          <button type="submit" className="btn btn-primary" disabled={busy || !prompt.trim()}>
            {phase === "starting" ? "Starting…" : phase === "running" ? "Running…" : phase === "finished" ? "Run again" : "Run it"}
          </button>
          <span className={styles.cap}>Each run is capped at ${(capCents / 100).toFixed(2)}.</span>
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </form>
      {phase !== "idle" && phase !== "starting" && <Transcript state={transcript} live={phase === "running"} />}
    </div>
  );
}
