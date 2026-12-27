"use client";

import { useEffect, useState } from "react";
import { Pause, Pencil, Play, RotateCcw, Timer, X } from "lucide-react";

const PRESET_MINUTES = [5, 15, 25, 45];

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
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.16);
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
  const [editing, setEditing] = useState(true);
  const [customMinutes, setCustomMinutes] = useState("25");
  const [durationSeconds, setDurationSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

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

  const startWithMinutes = (minsValue: number) => {
    const clamped = Math.min(180, Math.max(1, Math.round(minsValue)));
    const secs = clamped * 60;
    setCustomMinutes(String(clamped));
    setDurationSeconds(secs);
    setSecondsLeft(secs);
    setEditing(false);
    setRunning(true);
  };

  const handleManualStart = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customMinutes);
    if (!Number.isFinite(parsed) || parsed < 1) {
      startWithMinutes(25);
      return;
    }
    startWithMinutes(parsed);
  };

  if (editing) {
    return (
      <form
        onSubmit={handleManualStart}
        onClick={(e) => e.stopPropagation()}
        className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-900/15 bg-white/90 p-2 text-[11px] shadow-2xs"
      >
        <Timer className="h-3.5 w-3.5 text-teal-700 shrink-0" />
        <div className="flex items-center gap-1">
          {PRESET_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => startWithMinutes(m)}
              className="rounded-lg border border-slate-200 bg-[#FAF7F2] px-1.5 py-0.5 font-semibold text-slate-800 hover:border-teal-600 hover:bg-teal-50"
            >
              {m}m
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <input
            type="number"
            min={1}
            max={180}
            value={customMinutes}
            onChange={(e) => setCustomMinutes(e.target.value)}
            aria-label="Custom timer minutes"
            className="w-12 rounded-lg border border-slate-300 bg-white px-1.5 py-0.5 text-center font-mono text-[11px] font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
          />
          <span className="text-[10px] font-semibold text-slate-600">min</span>
          <button
            type="submit"
            className="rounded-lg bg-teal-700 px-2 py-0.5 font-semibold text-white hover:bg-teal-800"
          >
            Start
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus timer"
            className="rounded-lg p-0.5 text-slate-500 hover:bg-black/10 hover:text-slate-900"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </form>
    );
  }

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
          if (secondsLeft === 0) setSecondsLeft(durationSeconds);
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
          setSecondsLeft(durationSeconds);
        }}
        aria-label="Reset focus timer"
        className="rounded-full p-0.5 hover:bg-black/10"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={() => {
          setRunning(false);
          setEditing(true);
        }}
        aria-label="Edit timer duration"
        title="Change minutes"
        className="rounded-full p-0.5 hover:bg-black/10"
      >
        <Pencil className="h-3 w-3" />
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
