"use client";

import { useState } from "react";
import { Archive, RotateCcw, Trash2, X } from "lucide-react";
import type { BoardItem, NoteItem } from "@/types/dormboard";

interface ArchiveTrashModalProps {
  open: boolean;
  archivedNotes: NoteItem[];
  trashedNotes: NoteItem[];
  boards: BoardItem[];
  onClose: () => void;
  onRestore: (noteId: string) => void;
  onPermanentDelete: (noteId: string) => void;
  onEmptyTrash: () => void;
}

export function ArchiveTrashModal({
  open,
  archivedNotes,
  trashedNotes,
  boards,
  onClose,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}: ArchiveTrashModalProps) {
  const [tab, setTab] = useState<"archived" | "trashed">("trashed");

  if (!open) return null;

  const list = tab === "archived" ? archivedNotes : trashedNotes;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Archive and Trash"
    >
      <div className="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-900">
            Archive &amp; Trash
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close archive and trash"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white/70 px-5 py-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF7F2] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab("trashed")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                tab === "trashed"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Trash ({trashedNotes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("archived")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                tab === "archived"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              Archived ({archivedNotes.length})
            </button>
          </div>

          {tab === "trashed" && trashedNotes.length > 0 && (
            <button
              type="button"
              onClick={onEmptyTrash}
              className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Empty Trash
            </button>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
          {list.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-xs text-slate-500">
              {tab === "trashed"
                ? "Trash is empty. Deleted sticky notes appear here so you can restore them."
                : "No archived sticky notes yet."}
            </div>
          ) : (
            list.map((note) => {
              const board = boards.find((b) => b.id === note.boardId);
              return (
                <div
                  key={note.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {note.emoji ? `${note.emoji} ` : ""}
                      {note.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {board ? `${board.icon} ${board.name}` : "Board"} ·{" "}
                      {note.checklist.length} tasks
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRestore(note.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-teal-50 hover:border-teal-300 hover:text-teal-900"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                    {tab === "trashed" && (
                      <button
                        type="button"
                        onClick={() => onPermanentDelete(note.id)}
                        aria-label="Delete permanently"
                        className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
