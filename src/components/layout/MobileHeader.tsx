"use client";

import {
  AlertCircle,
  Calendar,
  ChevronDown,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  X,
} from "lucide-react";
import { getTagDotColor } from "@/lib/utils";
import type { BoardItem, DueFilterMode, FilterState } from "@/types/dormboard";

interface MobileHeaderProps {
  boards: BoardItem[];
  activeBoard: BoardItem;
  filters: FilterState;
  availableTags: { tag: string; count: number }[];
  searchOpen: boolean;
  isReadOnly: boolean;
  onToggleSearch: () => void;
  onSearchChange: (val: string) => void;
  onSelectBoard: (boardId: string) => void;
  onToggleStarred: () => void;
  onSetDueFilter: (mode: DueFilterMode) => void;
  onToggleTag: (tag: string) => void;
  onClearFilters: () => void;
  onOpenFilterDrawer: () => void;
  onOpenAiImport: () => void;
  onOpenAchievements: () => void;
}

export function MobileHeader({
  boards,
  activeBoard,
  filters,
  availableTags,
  searchOpen,
  isReadOnly,
  onToggleSearch,
  onSearchChange,
  onSelectBoard,
  onToggleStarred,
  onSetDueFilter,
  onToggleTag,
  onClearFilters,
  onOpenFilterDrawer,
  onOpenAiImport,
  onOpenAchievements,
}: MobileHeaderProps) {
  const hasFilters =
    filters.starredOnly ||
    (filters.dueFilter && filters.dueFilter !== "all") ||
    filters.colors.length > 0 ||
    filters.tags.length > 0 ||
    Boolean(filters.search);

  return (
    <header className="sm:hidden flex flex-col border-b border-slate-200/90 bg-[#FAF7F2] z-20">
      {/* Top Row */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 border border-amber-300/80 text-sm">
            📌
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-slate-900 leading-tight">
              DormBoard
            </div>
            <div className="text-[10px] font-medium text-slate-600 truncate">
              {activeBoard.subtitle ?? "Local-Only"}
            </div>
          </div>
        </div>

        {/* Board Switcher Dropdown */}
        <div className="relative flex items-center max-w-[140px]">
          <select
            aria-label="Switch board"
            value={activeBoard.id}
            onChange={(e) => onSelectBoard(e.target.value)}
            className="w-full appearance-none rounded-full border border-slate-200 bg-white py-1.5 pl-3 pr-7 text-xs font-semibold text-slate-800 shadow-2xs focus:border-teal-600 focus:outline-none truncate"
          >
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.icon} {b.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500" />
        </div>

        {/* Quick Search, AI Import, Trophy & Filter */}
        <div className="flex items-center gap-1 shrink-0">
          {!isReadOnly && (
            <button
              type="button"
              onClick={onOpenAiImport}
              aria-label="AI Quick Import"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-800 active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAchievements}
            aria-label="Achievements"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700 active:scale-[0.99]"
          >
            <Trophy className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search notes"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-[0.99] ${
              searchOpen || filters.search
                ? "border-teal-600 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenFilterDrawer}
            aria-label="Open filters"
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-[0.99] ${
              filters.colors.length > 0 || filters.tags.length > 0
                ? "border-teal-600 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Expandable Search Input */}
      {searchOpen && (
        <div className="px-3 pb-2">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={filters.search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search notes, tasks, or #tags..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-none"
            />
            {filters.search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Horizontal Filter Pills */}
      <div className="flex items-center gap-1.5 px-3 pb-2.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={onClearFilters}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            !hasFilters
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          All
        </button>

        <button
          type="button"
          onClick={onToggleStarred}
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            filters.starredOnly
              ? "border-amber-500 bg-amber-100 text-amber-950"
              : "border-slate-200 bg-white text-slate-700"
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

        <button
          type="button"
          onClick={() =>
            onSetDueFilter(filters.dueFilter === "today" ? "all" : "today")
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            filters.dueFilter === "today"
              ? "border-teal-600 bg-teal-50 text-teal-900"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          <Calendar className="h-3 w-3 text-teal-700" />
          Today
        </button>

        <button
          type="button"
          onClick={() =>
            onSetDueFilter(filters.dueFilter === "overdue" ? "all" : "overdue")
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition active:scale-[0.99] ${
            filters.dueFilter === "overdue"
              ? "border-rose-500 bg-rose-50 text-rose-900"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          <AlertCircle className="h-3 w-3 text-rose-600" />
          Overdue
        </button>

        {availableTags.map(({ tag }) => {
          const selected = filters.tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onToggleTag(tag)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition active:scale-[0.99] ${
                selected
                  ? "border-teal-600 bg-teal-50 text-teal-900 font-semibold"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: getTagDotColor(tag) }}
              />
              {tag.replace(/^#/, "")}
            </button>
          );
        })}
      </div>
    </header>
  );
}
