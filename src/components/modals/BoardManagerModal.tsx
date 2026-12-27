"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { createId } from "@/lib/utils";
import type { BoardItem, BoardViewMode, ColumnItem } from "@/types/dormboard";

interface BoardManagerModalProps {
  open: boolean;
  boards: BoardItem[];
  activeBoard: BoardItem;
  onClose: () => void;
  onSelectBoard: (boardId: string) => void;
  onCreateBoard: (input: {
    name: string;
    icon: string;
    subtitle?: string;
    viewMode?: BoardViewMode;
    columnTitles?: string[];
  }) => void;
  onUpdateBoard: (
    boardId: string,
    patch: Partial<
      Pick<BoardItem, "name" | "icon" | "subtitle" | "viewMode" | "columns">
    >
  ) => void;
  onDeleteBoard: (boardId: string) => void;
}

export function BoardManagerModal({
  open,
  boards,
  activeBoard,
  onClose,
  onSelectBoard,
  onCreateBoard,
  onUpdateBoard,
  onDeleteBoard,
}: BoardManagerModalProps) {
  const [newBoardName, setNewBoardName] = useState("");
  const [newBoardIcon, setNewBoardIcon] = useState("📌");
  const [newBoardCols, setNewBoardCols] = useState("To Do, In Progress, Review");
  const [editName, setEditName] = useState(activeBoard.name);
  const [editSubtitle, setEditSubtitle] = useState(activeBoard.subtitle ?? "");
  const [editColumns, setEditColumns] = useState<ColumnItem[]>(
    activeBoard.columns
  );
  const [newColTitle, setNewColTitle] = useState("");

  if (!open) return null;

  const handleSaveCurrentBoard = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCols = editColumns
      .map((c, idx) => ({
        ...c,
        title: c.title.trim() || `Column ${idx + 1}`,
        order: idx,
      }));
    if (cleanedCols.length === 0) return;

    onUpdateBoard(activeBoard.id, {
      name: editName.trim() || activeBoard.name,
      subtitle: editSubtitle.trim() || undefined,
      columns: cleanedCols,
    });
    onClose();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    const cols = newBoardCols
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onCreateBoard({
      name: newBoardName.trim(),
      icon: newBoardIcon || "📌",
      columnTitles: cols.length > 0 ? cols : ["To Do", "In Progress", "Review"],
    });
    setNewBoardName("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Manage Boards and Columns"
    >
      <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-900">
            Boards &amp; Columns Setup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close board manager"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Quick Switch / Delete Boards */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Your Local Boards ({boards.length})
            </h3>
            <div className="space-y-1.5">
              {boards.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center justify-between rounded-2xl border px-3 py-2 ${
                    b.id === activeBoard.id
                      ? "border-teal-600 bg-teal-50/70"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectBoard(b.id);
                      setEditName(b.name);
                      setEditSubtitle(b.subtitle ?? "");
                      setEditColumns(b.columns);
                    }}
                    className="flex items-center gap-2 text-left text-sm font-semibold text-slate-900 flex-1 min-w-0"
                  >
                    <span>{b.icon}</span>
                    <span className="truncate">{b.name}</span>
                  </button>
                  {boards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteBoard(b.id)}
                      aria-label={`Delete ${b.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Edit Active Board & Columns */}
          <form
            onSubmit={handleSaveCurrentBoard}
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Edit Active Board: {activeBoard.icon} {activeBoard.name}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Board Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subtitle / Dorm Label
                </label>
                <input
                  type="text"
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  placeholder="e.g., Local / Dorm 304"
                  className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Columns / Statuses
              </label>
              <div className="space-y-1.5">
                {editColumns.map((col, idx) => (
                  <div key={col.id} className="flex items-center gap-2">
                    <span className="w-5 text-center font-mono text-xs text-slate-400">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={col.title}
                      onChange={(e) =>
                        setEditColumns((prev) =>
                          prev.map((c) =>
                            c.id === col.id ? { ...c, title: e.target.value } : c
                          )
                        )
                      }
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                    {editColumns.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditColumns((prev) =>
                            prev.filter((c) => c.id !== col.id)
                          )
                        }
                        aria-label={`Remove column ${col.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newColTitle}
                    onChange={(e) => setNewColTitle(e.target.value)}
                    placeholder="New column title..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newColTitle.trim()) return;
                      setEditColumns((prev) => [
                        ...prev,
                        {
                          id: createId("col"),
                          title: newColTitle.trim(),
                          order: prev.length,
                        },
                      ]);
                      setNewColTitle("");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Column
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 active:scale-[0.99] transition"
              >
                Save Board Changes
              </button>
            </div>
          </form>

          {/* Create New Board */}
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Create New Board
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newBoardIcon}
                onChange={(e) => setNewBoardIcon(e.target.value)}
                maxLength={4}
                aria-label="New board emoji"
                className="w-12 text-center rounded-xl border border-slate-200 py-2 text-base"
              />
              <input
                type="text"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder="e.g., Spring Semester"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Columns (comma-separated)
              </label>
              <input
                type="text"
                value={newBoardCols}
                onChange={(e) => setNewBoardCols(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Board
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
