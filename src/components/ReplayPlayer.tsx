"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  emptyTranscript,
  reduceTranscript,
  type ReplayFile,
  type TranscriptEvent,
} from "@/lib/transcript";
import Transcript from "./Transcript";
import styles from "./ReplayPlayer.module.css";

// Playback pacing: real gaps between events are shortened, and the answer
// is typed out in small chunks, so a run of a minute or more plays in
// roughly 15-25 seconds while keeping its rhythm.
const SPEEDUP = 4;
const MIN_GAP_MS = 150;
const MAX_GAP_MS = 1500;
const TYPE_MS = 2500; // time to type out each answer
const TYPE_STEP_MS = 40;

type Step = { delay: number; ev: TranscriptEvent };

function schedule(replay: ReplayFile): Step[] {
  const steps: Step[] = [];
  let prevT = 0;
  for (const { t, ev } of replay.events) {
    const delay = Math.min(MAX_GAP_MS, Math.max(MIN_GAP_MS, (t - prevT) / SPEEDUP));
    prevT = t;
    if (ev.type === "message") {
      const chunks = ev.text.match(/\S+\s*|\s+/g) ?? [ev.text];
      const per = Math.max(1, Math.ceil(chunks.length / (TYPE_MS / TYPE_STEP_MS)));
      for (let i = 0; i < chunks.length; i += per) {
        steps.push({
          delay: i === 0 ? delay : TYPE_STEP_MS,
          ev: { type: "text_delta", messageId: ev.id, text: chunks.slice(i, i + per).join("") },
        });
      }
    }
    steps.push({ delay: ev.type === "message" ? TYPE_STEP_MS : delay, ev });
  }
  return steps;
}

function fullState(replay: ReplayFile) {
  return replay.events.map((e) => e.ev).reduce(reduceTranscript, emptyTranscript);
}

export default function ReplayPlayer({ replay }: { replay: ReplayFile }) {
  const finished = useMemo(() => fullState(replay), [replay]);
  const steps = useMemo(() => schedule(replay), [replay]);
  const [state, setState] = useState(finished);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const stop = () => {
    clearTimeout(timer.current);
    setPlaying(false);
    setState(finished);
  };

  const play = () => {
    clearTimeout(timer.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState(finished);
      return;
    }
    setPlaying(true);
    let s = emptyTranscript;
    setState(s);
    let i = 0;
    const next = () => {
      if (i >= steps.length) {
        setPlaying(false);
        return;
      }
      const step = steps[i++];
      timer.current = setTimeout(() => {
        s = reduceTranscript(s, step.ev);
        setState(s);
        next();
      }, step.delay);
    };
    next();
  };

  const seconds = Math.round(steps.reduce((sum, st) => sum + st.delay, 0) / 1000);
  const date = new Date(`${replay.recordedAt}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className={styles.replay}>
      <div className={styles.head}>
        <p className={styles.prompt}>
          <span className={styles.label}>Prompt</span> {replay.prompt}
        </p>
        <div className={styles.controls}>
          {playing ? (
            <button type="button" className="btn btn-ghost" onClick={stop}>Skip to the end</button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={play}>
              Watch it run <span className={styles.duration}>(about {seconds}s)</span>
            </button>
          )}
          <span className={styles.muted}>Recorded {date}, sped up.</span>
        </div>
      </div>
      <Transcript state={state} live={playing} />
    </div>
  );
}
