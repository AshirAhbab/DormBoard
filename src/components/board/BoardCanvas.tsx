"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Minus, Plus, RotateCcw, StickyNote } from "lucide-react";
import { BoardColumn } from "@/components/board/BoardColumn";
import { DragOverlayCard } from "@/components/board/DragOverlayCard";
import { StickyNoteCard } from "@/components/board/StickyNoteCard";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { getThemeMeta } from "@/lib/themes";
import type {
  BoardItem,
  BoardTheme,
  FilterState,
  NoteItem,
  StickyColor,
} from "@/types/dormboard";

interface BoardCanvasProps {
  board: BoardItem;
  notes: NoteItem[];
  totalBoardNotesCount: number;
  filters: FilterState;
  zoom: number;
  theme?: BoardTheme;
  isReadOnly: boolean;
  recentlyCompletedNoteId: string | null;
  onZoomChange: (nextZoom: number) => void;
  onQuickAdd: (columnId?: string) => void;
  onClearFilters: () => void;
  onToggleChecklist: (noteId: string, itemId: string) => void;
  onSetChecklistIndent: (noteId: string, itemId: string, indent: 0 | 1) => void;
  onResetChecklist: (noteId: string) => void;
  onToggleLock: (noteId: string) => void;
  onDuplicate: (noteId: string) => void;
  onSaveTemplate: (noteId: string) => void;
  onToggleStar: (noteId: string) => void;
  onChangeColor: (noteId: string, color: StickyColor) => void;
  onEditNote: (note: NoteItem) => void;
  onMoveNote: (noteId: string, targetColumnId: string, overNoteId?: string) => void;
  onArchive: (noteId: string) => void;
  onTrash: (noteId: string) => void;
}

export function BoardCanvas({
  board,
  notes,
  totalBoardNotesCount,
  filters,
  zoom,
  theme = "cork",
  isReadOnly,
  recentlyCompletedNoteId,
  onZoomChange,
  onQuickAdd,
  onClearFilters,
  onToggleChecklist,
  onSetChecklistIndent,
  onResetChecklist,
  onToggleLock,
  onDuplicate,
  onSaveTemplate,
  onToggleStar,
  onChangeColor,
  onEditNote,
  onMoveNote,
  onArchive,
  onTrash,
}: BoardCanvasProps) {
  const [activeDragNote, setActiveDragNote] = useState<NoteItem | null>(null);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const isLg = useMediaQuery("(min-width: 1024px)");
  const isXl = useMediaQuery("(min-width: 1280px)");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      // Touch scroll-safe activation delay per spec
      activationConstraint: { delay: 220, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sortedColumns = [...board.columns].sort((a, b) => a.order - b.order);

  const handleDragStart = (event: DragStartEvent) => {
    const draggedId = String(event.active.id);
    const found = notes.find((n) => n.id === draggedId) ?? null;
    setActiveDragNote(found);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragNote(null);
    const { active, over } = event;
    if (!over || isReadOnly) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    if (overId.startsWith("col:")) {
      const targetColumnId = overId.slice(4);
      onMoveNote(activeId, targetColumnId);
      return;
    }

    const overNote = notes.find((n) => n.id === overId);
    if (overNote) {
      onMoveNote(activeId, overNote.columnId, overNote.id);
    }
  };

  const hasActiveFilter =
    Boolean(filters.search) ||
    filters.starredOnly ||
    (filters.dueFilter && filters.dueFilter !== "all") ||
    filters.colors.length > 0 ||
    filters.tags.length > 0;

  const themeMeta = getThemeMeta(theme);

  // Masonry column count driven by viewport & zoom without leaving row-height gaps
  const masonryColCount =
    zoom <= 0.85
      ? isXl
        ? 5
        : isLg
        ? 4
        : 2
      : zoom >= 1.15
      ? isLg
        ? 3
        : 2
      : isXl
      ? 4
      : isLg
      ? 3
      : 2;

  const masonryBuckets = Array.from(
    { length: masonryColCount },
    () => [] as NoteItem[]
  );
  const masonryHeights = new Array<number>(masonryColCount).fill(0);

  for (const note of notes) {
    let minIdx = 0;
    for (let i = 1; i < masonryColCount; i += 1) {
      if (masonryHeights[i] < masonryHeights[minIdx]) {
        minIdx = i;
      }
    }
    masonryBuckets[minIdx].push(note);
    const estWeight =
      4 +
      (note.body ? Math.ceil(note.body.length / 42) : 0) +
      note.checklist.length * 1.4;
    masonryHeights[minIdx] += estWeight;
  }

  let quickNoteColIdx = 0;
  for (let i = 1; i < masonryColCount; i += 1) {
    if (masonryHeights[i] < masonryHeights[quickNoteColIdx]) {
      quickNoteColIdx = i;
    }
  }

  return (
    <main
      className={`relative flex-1 overflow-y-auto ${themeMeta.canvasClass} p-3 sm:p-5 lg:p-6 pb-24 sm:pb-16`}
    >
      {/* Empty Board or Empty Search State */}
      {notes.length === 0 ? (
        <div className="mx-auto mt-10 max-w-md rounded-3xl border border-amber-950/15 bg-[#FAF7F2]/95 p-6 text-center shadow-xl backdrop-blur-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <StickyNote className="h-6 w-6" />
          </div>
          {totalBoardNotesCount === 0 ? (
            <>
              <h2 className="text-base font-bold text-slate-900">
                This corkboard is empty
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Pin your first sticky note for classes, chores, groceries, or
                roommate reminders. Everything stays saved locally in your browser.
              </p>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => onQuickAdd()}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 active:scale-[0.99] transition"
                >
                  <Plus className="h-4 w-4" />
                  Pin First Note
                </button>
              )}
            </>
          ) : (
            <>
              <h2 className="text-base font-bold text-slate-900">
                No sticky notes match your filters
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Try clearing your search query, color swatches, or #tag filters.
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.99] transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear All Filters
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {/* Mobile (<640px): Always single-column stacked sticky notes */}
          {isMobile ? (
            <SortableContext
              items={notes.map((n) => n.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="mx-auto flex max-w-md flex-col gap-4">
                {notes.map((note) => (
                  <StickyNoteCard
                    key={note.id}
                    note={note}
                    columns={sortedColumns}
                    showColumnBadge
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
                    onMoveToColumn={(id, colId) => onMoveNote(id, colId)}
                    onArchive={onArchive}
                    onTrash={onTrash}
                  />
                ))}
              </div>
            </SortableContext>
          ) : board.viewMode === "columns" ? (
            /* Tablet & Desktop Kanban Multi-Column View */
            <div
              className={`grid gap-4 items-start ${
                sortedColumns.length <= 2
                  ? "grid-cols-1 md:grid-cols-2 max-w-5xl"
                  : sortedColumns.length === 3
                  ? "grid-cols-1 md:grid-cols-3"
                  : "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
              }`}
            >
              {sortedColumns.map((col) => {
                const colNotes = notes.filter((n) => n.columnId === col.id);
                return (
                  <BoardColumn
                    key={col.id}
                    column={col}
                    columns={sortedColumns}
                    notes={colNotes}
                    zoom={zoom}
                    isReadOnly={isReadOnly}
                    recentlyCompletedNoteId={recentlyCompletedNoteId}
                    onQuickAdd={(colId) => onQuickAdd(colId)}
                    onToggleChecklist={onToggleChecklist}
                    onSetChecklistIndent={onSetChecklistIndent}
                    onResetChecklist={onResetChecklist}
                    onToggleLock={onToggleLock}
                    onDuplicate={onDuplicate}
                    onSaveTemplate={onSaveTemplate}
                    onToggleStar={onToggleStar}
                    onChangeColor={onChangeColor}
                    onEditNote={onEditNote}
                    onMoveToColumn={(id, colId) => onMoveNote(id, colId)}
                    onArchive={onArchive}
                    onTrash={onTrash}
                  />
                );
              })}
            </div>
          ) : (
            /* Desktop/Tablet Masonry Corkboard View (zero vertical row-height gaps) */
            <SortableContext
              items={notes.map((n) => n.id)}
              strategy={rectSortingStrategy}
            >
              <div
                className="grid gap-4 items-start"
                style={{
                  gridTemplateColumns: `repeat(${masonryColCount}, minmax(0, 1fr))`,
                }}
              >
                {masonryBuckets.map((colNotes, colIdx) => (
                  <div key={colIdx} className="flex flex-col gap-4 min-w-0">
                    {colNotes.map((note) => (
                      <StickyNoteCard
                        key={note.id}
                        note={note}
                        columns={sortedColumns}
                        showColumnBadge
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
                        onMoveToColumn={(id, colId) => onMoveNote(id, colId)}
                        onArchive={onArchive}
                        onTrash={onTrash}
                      />
                    ))}

                    {/* + Quick Note Dashed Card placed in the shortest column */}
                    {!isReadOnly && colIdx === quickNoteColIdx && (
                      <button
                        type="button"
                        onClick={() => onQuickAdd()}
                        className={`flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-sm font-semibold active:scale-[0.99] transition ${
                      themeMeta.isDark
                        ? "border-slate-600/80 bg-slate-800/45 text-slate-200 hover:bg-slate-800/75 hover:border-teal-400 hover:text-teal-300"
                        : "border-amber-950/25 bg-[#FAF7F2]/45 text-amber-950/80 hover:bg-[#FAF7F2]/75 hover:border-teal-700 hover:text-teal-900"
                    }`}
                      >
                        <Plus className="h-5 w-5" />
                        Quick Note
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </SortableContext>
          )}

          <DragOverlay>
            {activeDragNote ? <DragOverlayCard note={activeDragNote} /> : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Desktop Bottom-Right Zoom Pill */}
      <div className="hidden lg:flex fixed bottom-5 right-6 z-20 items-center rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-1 shadow-lg backdrop-blur-sm">
        <button
          type="button"
          onClick={() => onZoomChange(zoom - 0.1)}
          disabled={zoom <= 0.75}
          aria-label="Zoom out"
          className="rounded-xl p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 active:scale-95 transition"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onZoomChange(1)}
          title="Reset zoom to 100%"
          className="px-2.5 font-mono text-xs font-bold text-slate-800 hover:text-teal-700"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => onZoomChange(zoom + 0.1)}
          disabled={zoom >= 1.25}
          aria-label="Zoom in"
          className="rounded-xl p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 active:scale-95 transition"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </main>
  );
}
