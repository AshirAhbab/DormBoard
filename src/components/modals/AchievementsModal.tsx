"use client";

import { CheckCircle2, Lock, Trophy, X } from "lucide-react";
import {
  ACHIEVEMENTS_CATALOG,
  createEmptyAchievements,
} from "@/lib/achievements";
import type { AchievementsState } from "@/types/dormboard";

interface AchievementsModalProps {
  open: boolean;
  achievements?: AchievementsState;
  onClose: () => void;
}

export function AchievementsModal({
  open,
  achievements,
  onClose,
}: AchievementsModalProps) {
  if (!open) return null;

  const data = achievements ?? createEmptyAchievements();
  const unlockedSet = new Set(data.unlockedIds);
  const unlockedCount = unlockedSet.size;
  const totalCount = ACHIEVEMENTS_CATALOG.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Achievements and Milestones"
    >
      <div className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Achievements &amp; Milestones
              </h2>
              <p className="text-[11px] text-slate-500">
                {unlockedCount}/{totalCount} unlocked ·{" "}
                {data.totalTasksCompleted} total checklist tasks completed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {ACHIEVEMENTS_CATALOG.map((item) => {
            const unlocked = unlockedSet.has(item.id);
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                  unlocked
                    ? "border-amber-300 bg-amber-50/80 shadow-2xs"
                    : "border-slate-200 bg-white/75 opacity-75"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${
                      unlocked
                        ? "bg-amber-100 border border-amber-300"
                        : "bg-slate-100 grayscale"
                    }`}
                  >
                    {item.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-600 leading-snug">
                      {item.description}
                    </div>
                  </div>
                </div>
                {unlocked ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
