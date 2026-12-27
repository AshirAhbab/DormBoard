"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer, X } from "lucide-react";

const POMODORO_SECONDS = 25 * 60;

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16); // A5
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.56);
  } catch {
    // Ignore audio context restrictions
  }
}

interface PomodoroChipProps {
  onClose: () => void;
}

export function PomodoroChip({ onClose }: PomodoroChipProps) {
  const [secondsLeft, setSecondsLeft] = useState(POMODORO_SECONDS);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shadow-2xs">
      <Timer
        className={`h-3.5 w-3.5 ${
          secondsLeft === 0
            ? "text-emerald-600"
            : running
            ? "text-teal-700 animate-pulse"
            : "text-slate-500"
        }`}
      />
      <span className="font-mono font-bold tabular-nums">
        {secondsLeft === 0 ? "Done!" : `${mins}:${secs}`}
      </span>
      <button
        type="button"
        onClick={() => {
          if (secondsLeft === 0) setSecondsLeft(POMODORO_SECONDS);
          setRunning((r) => !r);
        }}
        aria-label={running ? "Pause focus timer" : "Start focus timer"}
        className="rounded-full p-0.5 hover:bg-black/10"
      >
        {running ? (
          <Pause className="h-3 w-3" />
        ) : (
          <Play className="h-3 w-3" />
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          setRunning(false);
          setSecondsLeft(POMODORO_SECONDS);
        }}
        aria-label="Reset focus timer"
        className="rounded-full p-0.5 hover:bg-black/10"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close focus timer"
        className="rounded-full p-0.5 text-slate-500 hover:bg-black/10 hover:text-slate-900"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
