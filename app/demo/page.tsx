"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import "./demo.css";
import {
  IntroScene,
  ProblemScene,
  SolutionScene,
  MenuScene,
  QrScene,
  VoiceScene,
  CartScene,
  TokenScene,
  OrdersScene,
  BillingScene,
  OutroScene,
} from "./scenes";

type SceneComp = ComponentType<{ paused: boolean; instant?: boolean }>;

const TIMELINE: { dur: number; Scene: SceneComp }[] = [
  { dur: 6, Scene: IntroScene },
  { dur: 8, Scene: ProblemScene },
  { dur: 7, Scene: SolutionScene },
  { dur: 10, Scene: MenuScene },
  { dur: 8, Scene: QrScene },
  { dur: 15, Scene: VoiceScene },
  { dur: 9, Scene: CartScene },
  { dur: 9, Scene: TokenScene },
  { dur: 9, Scene: OrdersScene },
  { dur: 7, Scene: BillingScene },
  { dur: 7, Scene: OutroScene },
];

const TOTAL = TIMELINE.reduce((s, x) => s + x.dur, 0) * 1000;

export default function DemoPage() {
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);

  useEffect(() => {
    if (!playing) return;
    lastRef.current = performance.now();
    const loop = (now: number) => {
      const dt = now - lastRef.current;
      lastRef.current = now;
      setElapsed((e) => Math.min(TOTAL, e + dt));
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]);

  // spacebar toggles play/pause, arrows seek ±5s
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        setElapsed((t) => {
          const next = Math.min(TOTAL, t + 5000);
          if (t >= TOTAL && next < TOTAL) setPlaying(true);
          return next;
        });
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        setElapsed((t) => {
          const next = Math.max(0, t - 5000);
          if (t >= TOTAL && next < TOTAL) setPlaying(true);
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // derive active scene from elapsed
  let acc = 0;
  let idx = 0;
  for (let i = 0; i < TIMELINE.length; i++) {
    if (elapsed < acc + TIMELINE[i].dur * 1000) {
      idx = i;
      break;
    }
    acc += TIMELINE[i].dur * 1000;
    idx = i;
  }

  const { Scene } = TIMELINE[idx];
  const finished = elapsed >= TOTAL;

  // wipe transition: veil sweeps in, scene swaps while covered, veil sweeps out
  const idxRef = useRef(0);
  useEffect(() => {
    idxRef.current = idx;
  });
  const [shown, setShown] = useState(0);
  const [veil, setVeil] = useState<number | null>(null);
  if (shown !== idx && veil === null) setVeil(idx);
  useEffect(() => {
    if (veil === null) return;
    const swap = setTimeout(() => setShown(idxRef.current), 550); // screen fully covered
    const done = setTimeout(() => setVeil(null), 1250);
    return () => {
      clearTimeout(swap);
      clearTimeout(done);
    };
  }, [veil]);

  const toggle = () => {
    if (finished) {
      setElapsed(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  return (
    <main
      className={`fixed inset-0 select-none overflow-hidden bg-[#0b0c0f] font-sans text-white ${playing ? "" : "paused"}`}
      style={{ cursor: playing ? "none" : "default" }}
    >
      {/* active scene — remounts on swap so its entrance animations play */}
      <div key={shown} className="scene-enter absolute inset-0">
        <Scene paused={!playing} />
      </div>

      {/* wipe veil — sweeps in from the right, covers the scene swap, sweeps out left */}
      {veil !== null && (
        <div key={veil} className="veil-sweep pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-0 bg-[#0b0c0f]" />
          <div className="absolute inset-y-0 left-0 w-1.5 bg-tray" />
          <div className="absolute inset-y-0 right-0 w-1.5 bg-tray" />
        </div>
      )}

      {/* progress bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 h-1 bg-white/10">
        <div className="h-full bg-tray transition-none" style={{ width: `${(elapsed / TOTAL) * 100}%` }} />
      </div>

      {/* only control: play / pause — hidden while playing so the recording stays clean */}
      <div
        className={`absolute bottom-4 right-4 z-30 flex flex-col items-end gap-1.5 transition-opacity duration-300 ${
          playing ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="text-[10px] uppercase tracking-widest text-white/30">space play · ← → ±5s</span>
        <button
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="flex size-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
        >
          {finished ? (
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5">
              <path d="M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
            </svg>
          ) : playing ? (
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" className="size-5">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      </div>
    </main>
  );
}
