"use client";

import { Check, CheckCircle2, X } from "lucide-react";
import { STICKY_COLORS, getTagDotColor } from "@/lib/utils";
import type { FilterState, StickyColor, StorageStats } from "@/types/dormboard";

interface FilterDrawerProps {
  open: boolean;
  filters: FilterState;
  availableTags: { tag: string; count: number }[];
  storageStats: StorageStats;
  onClose: () => void;
  onToggleColor: (color: StickyColor) => void;
  onToggleTag: (tag: string) => void;
  onToggleStarred: () => void;
  onClearFilters: () => void;
}

export function FilterDrawer({
  open,
  filters,
  availableTags,
  storageStats,
  onClose,
  onToggleColor,
  onToggleTag,
  onToggleStarred,
  onClearFilters,
}: FilterDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Right-hand drawer on Tablet, bottom/side sheet on Mobile */}
      <aside
        aria-label="Color and Tag Filters"
        className="relative z-10 flex h-full w-full max-w-xs flex-col border-l border-slate-200 bg-[#FAF7F2] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <h2 className="text-base font-bold text-slate-900">
            Color &amp; Tag Filter
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Starred Toggle */}
          <div>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 cursor-pointer">
              <span className="text-sm font-semibold text-slate-800">
                ★ Starred / Pinned Only
              </span>
              <input
                type="checkbox"
                checked={filters.starredOnly}
                onChange={onToggleStarred}
                className="h-4 w-4 accent-teal-700"
              />
            </label>
          </div>

          {/* Filter by Color */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
              Filter by Color
            </h3>
            <div className="grid grid-cols-6 gap-2.5">
              {STICKY_COLORS.map((color) => {
                const selected = filters.colors.includes(color.id);
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => onToggleColor(color.id)}
                    title={color.label}
                    aria-label={color.label}
                    aria-pressed={selected}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-95 ${
                      selected
                        ? "border-slate-900 ring-2 ring-teal-700 ring-offset-2"
                        : "border-slate-400/50 hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.swatch }}
                  >
                    {selected && <Check className="h-4 w-4 text-slate-900" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter by Tags */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
              Filter by Tags
            </h3>
            {availableTags.length === 0 ? (
              <p className="text-xs text-slate-500">
                No tags on this board yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availableTags.map(({ tag, count }) => {
                  const selected = filters.tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onToggleTag(tag)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                        selected
                          ? "border-teal-600 bg-teal-50 text-teal-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: getTagDotColor(tag) }}
                      />
                      <span>{tag}</span>
                      <span className="text-[10px] text-slate-500">
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 p-4 space-y-3 bg-white">
          <button
            type="button"
            onClick={onClearFilters}
            className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2] py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 active:scale-[0.99] transition"
          >
            Clear Filters
          </button>
          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-3 py-2 text-[11px] font-medium text-emerald-900">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>Saved locally to browser · {storageStats.formatted}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
