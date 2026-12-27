"use client";

import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  Columns3,
  Command,
  Download,
  Filter,
  LayoutGrid,
  Minus,
  Plus,
  Search,
  Share2,
  Sparkles,
  Star,
  Trophy,
  Undo2,
  X,
} from "lucide-react";
import { BOARD_THEMES } from "@/lib/themes";
import { STICKY_COLORS, getTagDotColor } from "@/lib/utils";
import type {
  BoardItem,
  BoardTheme,
  BoardViewMode,
  DueFilterMode,
  FilterState,
  NoteSortBy,
  StickyColor,
  StorageStats,
} from "@/types/dormboard";

interface TopToolbarProps {
  activeBoard: BoardItem;
  filters: FilterState;
  availableTags: { tag: string; count: number }[];
  zoom: number;
  theme?: BoardTheme;
  sortBy?: NoteSortBy;
  achievementsCount: number;
  undoCount: number;
  storageStats: StorageStats;
  isFilterDrawerOpen: boolean;
  isReadOnly: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onToggleStarred: () => void;
  onSetDueFilter: (mode: DueFilterMode) => void;
  onToggleColor: (color: StickyColor) => void;
  onToggleTag: (tag: string) => void;
  onClearFilters: () => void;
  onNewNote: () => void;
  onOpenAiImport: () => void;
  onOpenAchievements: () => void;
  onOpenImportExport: () => void;
  onOpenShare: () => void;
  onUndo: () => void;
  onZoomChange: (nextZoom: number) => void;
  onThemeChange: (theme: BoardTheme) => void;
  onSortChange: (sort: NoteSortBy) => void;
  onViewModeChange: (mode: BoardViewMode) => void;
  onToggleFilterDrawer: () => void;
  onOpenCommandPalette: () => void;
}

export function TopToolbar({
  activeBoard,
  filters,
  availableTags,
  zoom,
  theme = "cork",
  sortBy = "manual",
  achievementsCount,
  undoCount,
  storageStats,
  isFilterDrawerOpen,
  isReadOnly,
  searchInputRef,
  onSearchChange,
  onToggleStarred,
  onSetDueFilter,
  onToggleColor,
  onToggleTag,
  onClearFilters,
  onNewNote,
  onOpenAiImport,
  onOpenAchievements,
  onOpenImportExport,
  onOpenShare,
  onUndo,
  onZoomChange,
  onThemeChange,
  onSortChange,
  onViewModeChange,
  onToggleFilterDrawer,
  onOpenCommandPalette,
}: TopToolbarProps) {
  const activeFilterCount =
    (filters.starredOnly ? 1 : 0) +
    (filters.dueFilter && filters.dueFilter !== "all" ? 1 : 0) +
    filters.colors.length +
    filters.tags.length;

  return (
    <header className="hidden sm:flex flex-col border-b border-slate-200/90 bg-white/95 backdrop-blur-sm z-20">
      {/* Row 1: Primary controls */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        {/* Tablet Brand (visible sm..lg when sidebar is hidden) */}
        <div className="flex items-center gap-2.5 lg:hidden shrink-0">
          <span className="text-xl leading-none">📌</span>
          <div className="flex items-center gap-2">
            <span className="text-base font-bold tracking-tight text-slate-900">
              DormBoard
            </span>
            <span className="rounded-full border border-slate-200 bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Local-Only
            </span>
          </div>
        </div>

        {/* Desktop Search input */}
        <div className="hidden lg:flex relative flex-1 max-w-md items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes, tags, or tasks... (Ctrl+K)"
            aria-label="Search notes, tags, or tasks"
            className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/70 py-2 pl-9 pr-20 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/15 transition"
          />
          {filters.search ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="absolute right-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 hover:text-slate-800"
              title="Open Command Palette (Ctrl/Cmd+K)"
            >
              <Command className="h-2.5 w-2.5" />K
            </button>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 ml-auto">
          {/* View mode toggle (Corkboard Grid vs Kanban Columns) */}
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 bg-[#FAF7F2] p-0.5"
            role="group"
            aria-label="Board layout"
          >
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              disabled={isReadOnly}
              title="Corkboard Grid view"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                activeBoard.viewMode === "grid"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Board</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("columns")}
              disabled={isReadOnly}
              title="Kanban Columns view"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                activeBoard.viewMode === "columns"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Columns</span>
            </button>
          </div>

          {/* Zoom Controls (visible on Tablet top bar & also available bottom-right on Desktop) */}
          <div className="flex lg:hidden items-center rounded-xl border border-slate-200 bg-[#FAF7F2] px-1 py-0.5">
            <button
              type="button"
              onClick={() => onZoomChange(zoom - 0.1)}
              disabled={zoom <= 0.75}
              aria-label="Zoom out"
              className="rounded-lg p-1 text-slate-600 hover:bg-white disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-xs font-semibold text-slate-700">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(zoom + 0.1)}
              disabled={zoom >= 1.25}
              aria-label="Zoom in"
              className="rounded-lg p-1 text-slate-600 hover:bg-white disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Undo */}
          <button
            type="button"
            onClick={onUndo}
            disabled={undoCount === 0 || isReadOnly}
            title="Undo last action (Ctrl+Z)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 active:scale-[0.99] transition"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Undo</span>
          </button>

          {/* AI JSON Import button (1A) */}
          <button
            type="button"
            onClick={onOpenAiImport}
            disabled={isReadOnly}
            title="Create notes from AI JSON"
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-40 active:scale-[0.99] transition"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            <span className="hidden xl:inline">AI Import</span>
          </button>

          {/* Achievements Trophy button (Tablet quick access) */}
          <button
            type="button"
            onClick={onOpenAchievements}
            title="Achievements & Milestones"
            className="inline-flex lg:hidden items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 active:scale-[0.99] transition"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-600" />
            <span>{achievementsCount}</span>
          </button>

          {/* Import/Export */}
          <button
            type="button"
            onClick={onOpenImportExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Backup</span>
          </button>

          {/* Tablet Filter Drawer Toggle */}
          <button
            type="button"
            onClick={onToggleFilterDrawer}
            className={`inline-flex lg:hidden items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold active:scale-[0.99] transition ${
              isFilterDrawerOpen || activeFilterCount > 0
                ? "border-teal-600 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            Filter
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-teal-700 px-1.5 py-0.2 text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Share snapshot (Tablet quick access) */}
          <button
            type="button"
            onClick={onOpenShare}
            title="Share read-only snapshot link"
            className="hidden sm:inline-flex lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition"
          >
            <Share2 className="h-4 w-4" />
          </button>

          {/* New Note CTA */}
          <button
            type="button"
            onClick={onNewNote}
            disabled={isReadOnly}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-teal-900/15 hover:bg-teal-800 disabled:opacity-40 active:scale-[0.99] transition"
          >
            <Plus className="h-4 w-4" />
            New Note
          </button>

          {/* Desktop Local Storage status badge */}
          <button
            type="button"
            onClick={onOpenImportExport}
            className="hidden xl:flex items-center gap-2 rounded-xl border border-slate-200 bg-[#FAF7F2] px-3 py-1.5 text-left hover:bg-slate-100 transition"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <div className="leading-tight">
              <div className="text-[11px] font-semibold text-slate-800">
                Local Storage
              </div>
              <div className="font-mono text-[10px] text-slate-500">
                {storageStats.formatted} used
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Row 2: Search (on Tablet) + Filter Chips */}
      <div className="flex items-center gap-2 px-4 pb-2.5 pt-0.5 overflow-x-auto no-scrollbar">
        {/* Tablet search input */}
        <div className="relative flex lg:hidden w-56 shrink-0 items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes... (Ctrl+K)"
            aria-label="Search notes"
            className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2] py-1.5 pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* All Notes chip */}
        <button
          type="button"
          onClick={onClearFilters}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            activeFilterCount === 0 && !filters.search
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All Notes
        </button>

        {/* Starred chip */}
        <button
          type="button"
          onClick={onToggleStarred}
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            filters.starredOnly
              ? "border-amber-500 bg-amber-100 text-amber-950"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Star
            className={`h-3 w-3 ${
              filters.starredOnly
                ? "fill-amber-500 text-amber-600"
                : "text-amber-500"
            }`}
          />
          Starred
        </button>

        {/* Due Today & Overdue Smart Filters (4C) */}
        <button
          type="button"
          onClick={() =>
            onSetDueFilter(filters.dueFilter === "today" ? "all" : "today")
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            filters.dueFilter === "today"
              ? "border-teal-600 bg-teal-50 text-teal-900"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Calendar className="h-3 w-3 text-teal-700" />
          Due Today
        </button>
        <button
          type="button"
          onClick={() =>
            onSetDueFilter(filters.dueFilter === "overdue" ? "all" : "overdue")
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            filters.dueFilter === "overdue"
              ? "border-rose-500 bg-rose-50 text-rose-900"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <AlertCircle className="h-3 w-3 text-rose-600" />
          Overdue
        </button>

        {/* Quick color dots (Desktop) */}
        <div className="hidden lg:flex items-center gap-1 pl-1 border-l border-slate-200 shrink-0">
          {STICKY_COLORS.map((c) => {
            const active = filters.colors.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onToggleColor(c.id)}
                title={`Filter ${c.label}`}
                aria-label={`Filter by ${c.label}`}
                className={`h-5 w-5 rounded-full border transition active:scale-[0.95] ${
                  active
                    ? "ring-2 ring-teal-700 ring-offset-1 border-slate-900"
                    : "border-slate-400/50 hover:scale-110"
                }`}
                style={{ backgroundColor: c.swatch }}
              />
            );
          })}
        </div>

        {/* Quick tag chips */}
        {availableTags.slice(0, 5).map(({ tag }) => {
          const active = filters.tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onToggleTag(tag)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition active:scale-[0.99] ${
                active
                  ? "border-teal-600 bg-teal-50 text-teal-900 font-semibold"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: getTagDotColor(tag) }}
              />
              {tag}
            </button>
          );
        })}

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onClearFilters}
            className="shrink-0 text-xs font-semibold text-teal-700 hover:underline ml-1"
          >
            Reset
          </button>
        )}

        {/* Right-aligned Sort & Theme Controls (4H & 4I) */}
        <div className="ml-auto flex items-center gap-2 shrink-0 pl-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs">
            <ArrowUpDown className="h-3 w-3 text-slate-500" />
            <select
              aria-label="Sort notes"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as NoteSortBy)}
              className="bg-transparent py-0.5 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="manual">Manual Order</option>
              <option value="due">Due Date</option>
              <option value="progress">Completion %</option>
              <option value="color">Note Color</option>
              <option value="updated">Last Updated</option>
            </select>
          </div>

          <div
            className="hidden md:flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1"
            title="Board surface theme"
          >
            {BOARD_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onThemeChange(t.id)}
                title={t.label}
                aria-label={`Switch theme to ${t.label}`}
                className={`h-4 w-4 rounded-full border transition ${
                  theme === t.id
                    ? "ring-2 ring-teal-700 ring-offset-1 border-slate-900 scale-110"
                    : "border-slate-300 hover:scale-105"
                }`}
                style={{ backgroundColor: t.swatch }}
              />
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
