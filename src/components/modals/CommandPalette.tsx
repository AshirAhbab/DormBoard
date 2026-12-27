"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  Command,
  Download,
  Palette,
  Plus,
  Search,
  Share2,
  Sparkles,
  StickyNote,
  Trophy,
  Undo2,
  X,
} from "lucide-react";
import type { BoardItem, NoteItem } from "@/types/dormboard";

interface CommandPaletteProps {
  open: boolean;
  boards: BoardItem[];
  notes: NoteItem[];
  undoCount: number;
  isReadOnly: boolean;
  onClose: () => void;
  onSelectBoard: (boardId: string) => void;
  onEditNote: (note: NoteItem) => void;
  onNewNote: () => void;
  onOpenAiImport: () => void;
  onOpenAchievements: () => void;
  onCycleTheme: () => void;
  onUndo: () => void;
  onOpenImportExport: () => void;
  onOpenShare: () => void;
  onOpenArchiveTrash: () => void;
}

export function CommandPalette({
  open,
  boards,
  notes,
  undoCount,
  isReadOnly,
  onClose,
  onSelectBoard,
  onEditNote,
  onNewNote,
  onOpenAiImport,
  onOpenAchievements,
  onCycleTheme,
  onUndo,
  onOpenImportExport,
  onOpenShare,
  onOpenArchiveTrash,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const matchingBoards = useMemo(
    () =>
      boards.filter(
        (b) => !q || b.name.toLowerCase().includes(q)
      ),
    [boards, q]
  );

  const matchingNotes = useMemo(
    () =>
      notes
        .filter((n) => n.status === "active")
        .filter(
          (n) =>
            !q ||
            n.title.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q)) ||
            (n.body ?? "").toLowerCase().includes(q)
        )
        .slice(0, 8),
    [notes, q]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 pt-14 sm:pt-24 px-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to board, search sticky notes, or run an action..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto p-2 space-y-3">
          {/* Quick Actions */}
          <div>
            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Actions
            </div>
            <div className="space-y-0.5">
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNewNote();
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-teal-50 hover:text-teal-900"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="h-4 w-4 text-teal-700" />
                    New Sticky Note
                  </span>
                  <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                    N
                  </kbd>
                </button>
              )}
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAiImport();
                  }}
                  className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                >
                  <Sparkles className="h-4 w-4 text-teal-700" />
                  AI Quick-Import (Paste JSON)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAchievements();
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Trophy className="h-4 w-4 text-amber-600" />
                View Achievements &amp; Milestones
              </button>
              <button
                type="button"
                onClick={() => {
                  onCycleTheme();
                  onClose();
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Palette className="h-4 w-4 text-slate-500" />
                Switch Board Theme
              </button>
              <button
                type="button"
                disabled={undoCount === 0 || isReadOnly}
                onClick={() => {
                  onUndo();
                  onClose();
                }}
                className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
              >
                <span className="flex items-center gap-2">
                  <Undo2 className="h-4 w-4 text-slate-500" />
                  Undo Last Change
                </span>
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                  Ctrl+Z
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImportExport();
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Download className="h-4 w-4 text-slate-500" />
                Import / Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShare();
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Share2 className="h-4 w-4 text-slate-500" />
                Share Read-Only Snapshot Link
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenArchiveTrash();
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Archive className="h-4 w-4 text-slate-500" />
                Open Archive &amp; Trash
              </button>
            </div>
          </div>

          {/* Boards */}
          {matchingBoards.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Switch Board
              </div>
              <div className="space-y-0.5">
                {matchingBoards.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => {
                      onSelectBoard(board.id);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    <span>{board.icon}</span>
                    <span>{board.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {matchingNotes.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sticky Notes
              </div>
              <div className="space-y-0.5">
                {matchingNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      onSelectBoard(note.boardId);
                      onClose();
                      onEditNote(note);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <StickyNote className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span className="truncate font-semibold">
                        {note.emoji ? `${note.emoji} ` : ""}
                        {note.title}
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {note.tags.slice(0, 2).join(" ")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <Command className="h-3 w-3" />K to toggle
          </span>
          <span>N new note · / search · Esc close</span>
        </div>
      </div>
    </div>
  );
}
