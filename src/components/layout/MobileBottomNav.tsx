"use client";

import {
  CheckCircle2,
  Download,
  Filter,
  HardDriveDownload,
  LayoutGrid,
  ListTodo,
  Plus,
} from "lucide-react";
import type { StorageStats } from "@/types/dormboard";

interface MobileBottomNavProps {
  storageStats: StorageStats;
  activeTab: "board" | "lists";
  isReadOnly: boolean;
  onSelectBoardTab: () => void;
  onOpenListsManager: () => void;
  onAddNote: () => void;
  onOpenFilter: () => void;
  onOpenBackup: () => void;
}

export function MobileBottomNav({
  storageStats,
  activeTab,
  isReadOnly,
  onSelectBoardTab,
  onOpenListsManager,
  onAddNote,
  onOpenFilter,
  onOpenBackup,
}: MobileBottomNavProps) {
  return (
    <div className="sm:hidden relative z-30">
      {/* Floating "Saved locally to browser" Pill */}
      <div className="pointer-events-none absolute -top-11 left-0 right-0 flex justify-center px-3">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-lg backdrop-blur-sm">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Saved locally to browser ({storageStats.formatted})</span>
          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-900 hover:bg-slate-200 active:scale-[0.98]"
          >
            <Download className="h-3 w-3" />
            Export
          </button>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="grid grid-cols-5 items-end border-t border-slate-200/90 bg-[#FAF7F2]/95 px-2 pt-1.5 pb-safe backdrop-blur-md"
      >
        <button
          type="button"
          onClick={onSelectBoardTab}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition active:scale-[0.97] ${
            activeTab === "board"
              ? "text-amber-900 bg-amber-100/70"
              : "text-slate-600"
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Board</span>
        </button>

        <button
          type="button"
          onClick={onOpenListsManager}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition active:scale-[0.97] ${
            activeTab === "lists"
              ? "text-amber-900 bg-amber-100/70"
              : "text-slate-600"
          }`}
        >
          <ListTodo className="h-4 w-4" />
          <span>Lists</span>
        </button>

        {/* Centered Elevated Add Note FAB */}
        <div className="flex flex-col items-center justify-end pb-0.5">
          <button
            type="button"
            onClick={onAddNote}
            disabled={isReadOnly}
            aria-label="Add Note"
            className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg shadow-amber-700/30 ring-4 ring-[#FAF7F2] hover:bg-amber-600 disabled:opacity-40 active:scale-95 transition"
          >
            <Plus className="h-6 w-6" />
          </button>
          <span className="mt-0.5 text-[10px] font-semibold text-slate-700">
            Add Note
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenFilter}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-slate-600 active:scale-[0.97] transition"
        >
          <Filter className="h-4 w-4" />
          <span>Filter</span>
        </button>

        <button
          type="button"
          onClick={onOpenBackup}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-slate-600 active:scale-[0.97] transition"
        >
          <HardDriveDownload className="h-4 w-4" />
          <span>Backup</span>
        </button>
      </nav>
    </div>
  );
}
