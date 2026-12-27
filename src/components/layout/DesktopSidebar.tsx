"use client";

import {
  Archive,
  CheckCircle2,
  Cloud,
  Download,
  Plus,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { PrivacyBadge } from "@/components/ui/PrivacyBadge";
import { BOARD_THEMES } from "@/lib/themes";
import { getTagDotColor } from "@/lib/utils";
import type {
  BoardItem,
  BoardTheme,
  FilterState,
  StorageStats,
} from "@/types/dormboard";

interface DesktopSidebarProps {
  boards: BoardItem[];
  activeBoardId: string;
  boardCounts: Map<string, number>;
  availableTags: { tag: string; count: number }[];
  filters: FilterState;
  storageStats: StorageStats;
  cloudConnected: boolean;
  theme?: BoardTheme;
  achievementsUnlocked: number;
  achievementsTotal: number;
  archivedCount: number;
  trashedCount: number;
  isReadOnly: boolean;
  onSelectBoard: (boardId: string) => void;
  onOpenBoardManager: () => void;
  onToggleTag: (tag: string) => void;
  onOpenAiImport: () => void;
  onOpenAchievements: () => void;
  onThemeChange: (theme: BoardTheme) => void;
  onOpenImportExport: (tab?: "json" | "cloud") => void;
  onOpenShare: () => void;
  onOpenArchiveTrash: () => void;
}

export function DesktopSidebar({
  boards,
  activeBoardId,
  boardCounts,
  availableTags,
  filters,
  storageStats,
  cloudConnected,
  theme = "cork",
  achievementsUnlocked,
  achievementsTotal,
  archivedCount,
  trashedCount,
  isReadOnly,
  onSelectBoard,
  onOpenBoardManager,
  onToggleTag,
  onOpenAiImport,
  onOpenAchievements,
  onThemeChange,
  onOpenImportExport,
  onOpenShare,
  onOpenArchiveTrash,
}: DesktopSidebarProps) {
  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200/90 bg-[#FAF7F2] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-slate-200/70">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 border border-amber-300/80 shadow-sm text-lg">
            📌
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 leading-tight">
              DormBoard
            </h1>
            <p className="text-[11px] font-medium text-slate-600">
              v1.2 (Local-Only)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenShare}
          title="Share read-only snapshot link"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 active:scale-[0.99] transition"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Middle */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Boards Section */}
        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Boards
            </span>
            <button
              type="button"
              onClick={onOpenBoardManager}
              disabled={isReadOnly}
              title="Manage or create boards"
              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-40 active:scale-[0.99] transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Manage
            </button>
          </div>
          <nav className="space-y-1" aria-label="Boards">
            {boards.map((board) => {
              const isActive = board.id === activeBoardId && !isReadOnly;
              const count = boardCounts.get(board.id) ?? 0;
              return (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => onSelectBoard(board.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition active:scale-[0.99] ${
                    isActive
                      ? "bg-white text-slate-900 font-semibold shadow-sm border border-slate-200/90"
                      : "text-slate-700 hover:bg-white/70 hover:text-slate-900 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-base leading-none">{board.icon}</span>
                    <span className="truncate">{board.name}</span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? "bg-teal-50 text-teal-800"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tags Section */}
        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Categories / Tags
            </span>
            {filters.tags.length > 0 && (
              <button
                type="button"
                onClick={() => filters.tags.forEach((t) => onToggleTag(t))}
                className="text-[11px] font-semibold text-teal-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          {availableTags.length === 0 ? (
            <p className="px-2 text-xs text-slate-500">
              Add #tags on notes to filter here.
            </p>
          ) : (
            <div className="space-y-1">
              {availableTags.map(({ tag, count }) => {
                const selected = filters.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onToggleTag(tag)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium transition active:scale-[0.99] ${
                      selected
                        ? "bg-teal-50 text-teal-900 border border-teal-200 font-semibold"
                        : "text-slate-700 hover:bg-white/70 border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: getTagDotColor(tag) }}
                      />
                      <span className="truncate">{tag}</span>
                    </span>
                    <span className="text-[11px] text-slate-500">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Utility Links */}
        <div className="space-y-1 pt-2 border-t border-slate-200/70">
          <button
            type="button"
            onClick={onOpenAiImport}
            disabled={isReadOnly}
            className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-40 active:scale-[0.99] transition"
          >
            <Sparkles className="h-4 w-4 text-teal-700" />
            AI Quick-Import (JSON)
          </button>
          <button
            type="button"
            onClick={onOpenAchievements}
            className="w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-white/80 hover:text-slate-900 active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-amber-600" />
              Achievements
            </span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
              {achievementsUnlocked}/{achievementsTotal}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenBoardManager}
            disabled={isReadOnly}
            className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-white/80 hover:text-slate-900 disabled:opacity-40 active:scale-[0.99] transition"
          >
            <Settings2 className="h-4 w-4 text-slate-500" />
            Board &amp; Columns Setup
          </button>
          <button
            type="button"
            onClick={onOpenArchiveTrash}
            className="w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-white/80 hover:text-slate-900 active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2.5">
              {trashedCount > 0 ? (
                <Trash2 className="h-4 w-4 text-slate-500" />
              ) : (
                <Archive className="h-4 w-4 text-slate-500" />
              )}
              Archive &amp; Trash
            </span>
            {(archivedCount > 0 || trashedCount > 0) && (
              <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {archivedCount + trashedCount}
              </span>
            )}
          </button>

          {/* Theme Selector */}
          <div className="px-2.5 pt-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Board Theme
            </div>
            <div className="flex items-center gap-2">
              {BOARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onThemeChange(t.id)}
                  title={t.label}
                  aria-label={`Select ${t.label} theme`}
                  className={`h-6 w-6 rounded-full border transition ${
                    theme === t.id
                      ? "ring-2 ring-teal-700 ring-offset-2 border-slate-900 scale-105"
                      : "border-slate-300 hover:scale-105"
                  }`}
                  style={{ backgroundColor: t.swatch }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Storage & Privacy */}
      <div className="p-3 border-t border-slate-200/80 bg-[#F5F0E8] space-y-2.5">
        <PrivacyBadge compact />
        <div className="flex items-center justify-between text-xs text-slate-700 px-1">
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Stored locally
          </span>
          <span className="font-mono text-[11px] font-semibold text-slate-600">
            {storageStats.formatted}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenImportExport("json")}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-50 active:scale-[0.99] transition"
          >
            <Download className="h-3.5 w-3.5 text-teal-700" />
            Export / Import Backup
          </button>
          <button
            type="button"
            onClick={() => onOpenImportExport("cloud")}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-white active:scale-[0.99] transition"
          >
            <Cloud
              className={`h-3.5 w-3.5 ${
                cloudConnected ? "text-emerald-600" : "text-slate-500"
              }`}
            />
            {cloudConnected ? "Cloud API Connected" : "Connect Storage API"}
          </button>
        </div>
      </div>
    </aside>
  );
}
