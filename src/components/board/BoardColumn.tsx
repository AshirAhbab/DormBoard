"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { StickyNoteCard } from "@/components/board/StickyNoteCard";
import type { ColumnItem, NoteItem, StickyColor } from "@/types/dormboard";

interface BoardColumnProps {
  column: ColumnItem;
  columns: ColumnItem[];
  notes: NoteItem[];
  zoom: number;
  isReadOnly: boolean;
  recentlyCompletedNoteId: string | null;
  onQuickAdd: (columnId: string) => void;
  onToggleChecklist: (noteId: string, itemId: string) => void;
  onSetChecklistIndent: (noteId: string, itemId: string, indent: 0 | 1) => void;
  onResetChecklist: (noteId: string) => void;
  onToggleLock: (noteId: string) => void;
  onDuplicate: (noteId: string) => void;
  onSaveTemplate: (noteId: string) => void;
  onToggleStar: (noteId: string) => void;
  onChangeColor: (noteId: string, color: StickyColor) => void;
  onEditNote: (note: NoteItem) => void;
  onMoveToColumn: (noteId: string, columnId: string) => void;
  onArchive: (noteId: string) => void;
  onTrash: (noteId: string) => void;
}

export function BoardColumn({
  column,
  columns,
  notes,
  zoom,
  isReadOnly,
  recentlyCompletedNoteId,
  onQuickAdd,
  onToggleChecklist,
  onSetChecklistIndent,
  onResetChecklist,
  onToggleLock,
  onDuplicate,
  onSaveTemplate,
  onToggleStar,
  onChangeColor,
  onEditNote,
  onMoveToColumn,
  onArchive,
  onTrash,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col:${column.id}`,
    data: { type: "column", columnId: column.id },
  });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${column.title} column`}
      className={`flex flex-col rounded-2xl border p-3 transition-colors duration-150 min-h-[220px] ${
        isOver
          ? "border-teal-600 bg-[#FAF7F2]/95 ring-2 ring-teal-600/25"
          : "border-amber-950/15 bg-[#FAF7F2]/88 backdrop-blur-[2px]"
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between gap-2 px-1 pb-3">
        <h2 className="text-sm font-bold tracking-tight text-slate-900">
          {column.title}{" "}
          <span className="ml-0.5 text-xs font-semibold text-slate-500">
            ({notes.length})
          </span>
        </h2>
        {!isReadOnly && (
          <button
            type="button"
            onClick={() => onQuickAdd(column.id)}
            aria-label={`Add note to ${column.title}`}
            className="rounded-lg p-1 text-slate-500 hover:bg-amber-900/10 hover:text-slate-900 active:scale-95 transition"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Sortable Notes Stack */}
      <SortableContext
        items={notes.map((n) => n.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-3.5 flex-1">
          {notes.map((note) => (
            <StickyNoteCard
              key={note.id}
              note={note}
              columns={columns}
              zoom={zoom}
              isReadOnly={isReadOnly}
              justCompleted={recentlyCompletedNoteId === note.id}
              onToggleChecklist={onToggleChecklist}
              onSetChecklistIndent={onSetChecklistIndent}
              onResetChecklist={onResetChecklist}
              onToggleLock={onToggleLock}
              onDuplicate={onDuplicate}
              onSaveTemplate={onSaveTemplate}
              onToggleStar={onToggleStar}
              onChangeColor={onChangeColor}
              onEdit={onEditNote}
              onMoveToColumn={onMoveToColumn}
              onArchive={onArchive}
              onTrash={onTrash}
            />
          ))}

          {notes.length === 0 && (
            <div className="flex flex-1 min-h-[108px] items-center justify-center rounded-xl border border-dashed border-amber-900/25 bg-white/35 p-4 text-center text-xs font-medium text-slate-600">
              Drop a sticky note here
            </div>
          )}
        </div>
      </SortableContext>

      {/* Bottom Quick Note Slot */}
      {!isReadOnly && (
        <button
          type="button"
          onClick={() => onQuickAdd(column.id)}
          className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-400/70 bg-white/45 py-2.5 text-xs font-semibold text-slate-700 hover:bg-white/80 hover:border-teal-600 hover:text-teal-800 active:scale-[0.99] transition"
        >
          <Plus className="h-3.5 w-3.5" />
          Quick Note
        </button>
      )}
    </section>
  );
}
