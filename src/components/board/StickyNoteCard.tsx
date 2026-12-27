"use client";

import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Archive,
  BookmarkPlus,
  CalendarClock,
  Check,
  Copy,
  CornerDownRight,
  GripVertical,
  Lock,
  MoreHorizontal,
  MoveRight,
  Palette,
  Paperclip,
  Pencil,
  RotateCcw,
  Star,
  Timer,
  Trash2,
  Undo2,
  Unlock,
  User,
} from "lucide-react";
import { MarkdownBody } from "@/components/board/MarkdownBody";
import { PomodoroChip } from "@/components/board/PomodoroChip";
import { useSwipeIndent } from "@/hooks/useSwipeIndent";
import { STICKY_COLORS, formatDueSummary, getNoteProgress } from "@/lib/utils";
import type {
  ChecklistItem,
  ColumnItem,
  NoteItem,
  StickyColor,
} from "@/types/dormboard";

interface StickyNoteCardProps {
  note: NoteItem;
  columns: ColumnItem[];
  showColumnBadge?: boolean;
  isReadOnly?: boolean;
  justCompleted?: boolean;
  zoom?: number;
  onToggleChecklist: (noteId: string, itemId: string) => void;
  onSetChecklistIndent: (noteId: string, itemId: string, indent: 0 | 1) => void;
  onResetChecklist: (noteId: string) => void;
  onToggleLock: (noteId: string) => void;
  onDuplicate: (noteId: string) => void;
  onSaveTemplate: (noteId: string) => void;
  onToggleStar: (noteId: string) => void;
  onChangeColor: (noteId: string, color: StickyColor) => void;
  onEdit: (note: NoteItem) => void;
  onMoveToColumn: (noteId: string, columnId: string) => void;
  onArchive: (noteId: string) => void;
  onTrash: (noteId: string) => void;
}

function CardChecklistRow({
  item,
  canIndent,
  compact,
  isReadOnly,
  onToggle,
  onChangeIndent,
}: {
  item: ChecklistItem;
  canIndent: boolean;
  compact: boolean;
  isReadOnly: boolean;
  onToggle: () => void;
  onChangeIndent: (indent: 0 | 1) => void;
}) {
  const isIndented = item.indent === 1 && canIndent;
  const { offsetX, wasRecentSwipe, handlers } = useSwipeIndent({
    canIndent,
    isIndented,
    disabled: isReadOnly,
    onChangeIndent,
  });

  return (
    <li
      {...handlers}
      style={
        offsetX !== 0
          ? { transform: `translateX(${offsetX}px)` }
          : undefined
      }
      className={`group/chk relative flex items-start justify-between gap-1.5 touch-pan-y select-none transition-transform duration-75 ${
        isIndented
          ? "ml-5 pl-2.5 border-l-2 border-slate-900/15"
          : ""
      }`}
    >
      <label
        className={`flex items-start gap-2 flex-1 min-w-0 ${
          isReadOnly ? "cursor-default" : "cursor-pointer"
        }`}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={item.done}
          disabled={isReadOnly}
          onClick={() => {
            if (wasRecentSwipe()) return;
            onToggle();
          }}
          className={`mt-0.5 flex shrink-0 items-center justify-center rounded border transition active:scale-90 ${
            isIndented ? "h-3.5 w-3.5" : "h-4 w-4"
          } ${
            item.done
              ? "border-teal-700 bg-teal-700 text-white"
              : "border-slate-700/50 bg-white/75 hover:border-slate-900"
          }`}
        >
          {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
        </button>
        <span
          onClick={() => {
            if (isReadOnly || wasRecentSwipe()) return;
            onToggle();
          }}
          className={`leading-snug break-words ${
            compact || isIndented ? "text-[11px]" : "text-xs"
          } ${
            item.done
              ? "line-through text-slate-600"
              : "text-slate-900 font-medium"
          }`}
        >
          {item.text}
        </span>
      </label>

      {!isReadOnly && canIndent && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChangeIndent(isIndented ? 0 : 1);
          }}
          title={
            isIndented
              ? "Swipe left or click to promote to main checklist"
              : "Swipe right or click to nest as sub-checklist"
          }
          aria-label={
            isIndented ? "Promote to main checklist" : "Nest as sub-checklist"
          }
          className="opacity-0 group-hover/chk:opacity-100 focus:opacity-100 shrink-0 rounded p-0.5 text-slate-600/80 hover:bg-black/10 hover:text-slate-900 transition"
        >
          {isIndented ? (
            <Undo2 className="h-3 w-3" />
          ) : (
            <CornerDownRight className="h-3 w-3" />
          )}
        </button>
      )}
    </li>
  );
}

export function StickyNoteCard({
  note,
  columns,
  showColumnBadge = false,
  isReadOnly = false,
  justCompleted = false,
  zoom = 1,
  onToggleChecklist,
  onSetChecklistIndent,
  onResetChecklist,
  onToggleLock,
  onDuplicate,
  onSaveTemplate,
  onToggleStar,
  onChangeColor,
  onEdit,
  onMoveToColumn,
  onArchive,
  onTrash,
}: StickyNoteCardProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const isLocked = Boolean(note.locked);
  const canMutate = !isReadOnly && !isLocked;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: note.id,
    data: { type: "note", note },
    disabled: !canMutate,
  });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const palette =
    STICKY_COLORS.find((c) => c.id === note.color) ?? STICKY_COLORS[0];
  const due = formatDueSummary(note.dueLabel, note.dueDateISO);
  const progress = getNoteProgress(note);
  const currentCol = columns.find((c) => c.id === note.columnId);
  const compact = zoom < 0.9;
  const enlarged = zoom > 1.05;

  return (
    <article
      ref={setNodeRef}
      style={{
        ...style,
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
      className={`group relative rounded-xl border sticky-note-shadow sticky-curl transition-shadow duration-150 ${
        compact ? "p-3" : enlarged ? "p-5" : "p-3.5 sm:p-4"
      } ${isDragging ? "opacity-35 ring-2 ring-teal-700" : ""} ${
        progress.isComplete ? "ring-1 ring-emerald-600/35" : ""
      }`}
    >
      {/* Completion Micro-Celebration Burst (2C) */}
      {justCompleted && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 right-3 z-20 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-lg animate-sparkle-pop"
        >
          ✨ 100% Done!
        </div>
      )}
      {/* Top Tactile Accent: Pushpin / Masking Tape / Paperclip */}
      {note.pinStyle === "pin" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center"
        >
          <span
            className="h-4 w-4 rounded-full shadow-md border border-black/20"
            style={{
              background: `radial-gradient(circle at 32% 30%, #ffffff99, ${palette.pinColor} 58%, #00000055 100%)`,
            }}
          />
          <span className="h-1 w-1 rounded-full bg-black/25 -mt-0.5" />
        </div>
      )}
      {note.pinStyle === "tape" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 h-3.5 w-14 -rotate-1 rounded-[2px] bg-amber-50/80 border border-amber-900/10 shadow-2xs backdrop-blur-[1px]"
        />
      )}
      {note.pinStyle === "clip" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 right-4 text-slate-600/80 rotate-12"
        >
          <Paperclip className="h-5 w-5" />
        </div>
      )}

      {/* Header Row: Drag Handle + Title + Lock/Star */}
      <div className="flex items-start justify-between gap-2 pt-0.5">
        <div className="flex items-start gap-1.5 min-w-0 flex-1">
          {canMutate && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag ${note.title}`}
              title="Drag note"
              className="mt-0.5 shrink-0 touch-none cursor-grab active:cursor-grabbing rounded-md p-0.5 text-slate-600/75 hover:bg-black/8 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <h3
            onClick={() => canMutate && onEdit(note)}
            className={`font-bold text-slate-900 leading-snug break-words ${
              canMutate ? "cursor-pointer" : ""
            } ${compact ? "text-xs" : enlarged ? "text-base" : "text-sm"}`}
          >
            {note.emoji ? <span className="mr-1.5">{note.emoji}</span> : null}
            {note.title}
          </h3>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {isLocked && (
            <button
              type="button"
              onClick={() => !isReadOnly && onToggleLock(note.id)}
              title="Note locked (click to unlock)"
              aria-label="Unlock note"
              className="rounded-lg p-1 text-slate-700 hover:bg-black/8"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleStar(note.id)}
            disabled={!canMutate}
            aria-label={note.starred ? "Unpin starred note" : "Star and pin to top"}
            title={note.starred ? "Pinned to top" : "Star / pin to top"}
            className="rounded-lg p-1 text-slate-600 hover:bg-black/8 disabled:opacity-50 active:scale-95 transition"
          >
            <Star
              className={`h-4 w-4 ${
                note.starred
                  ? "fill-amber-500 text-amber-600"
                  : "text-slate-600/70"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Optional Markdown Body Copy (4A) */}
      {note.body && <MarkdownBody text={note.body} compact={compact} />}

      {/* Per-Note Progress Bar (2A) + Custom Completion Badge (3A) */}
      {progress.total > 0 && (
        <div className="mt-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
            <span
              className={
                progress.isComplete ? "text-emerald-900" : "text-slate-700"
              }
            >
              {progress.done}/{progress.total} tasks · {progress.percent}%
            </span>
            {progress.isComplete && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-700/25 bg-emerald-600/15 px-2 py-0.5 text-[10px] font-bold text-emerald-950">
                <span>{note.completionBadge?.emoji ?? "✅"}</span>
                <span>{note.completionBadge?.label ?? "Completed"}</span>
              </span>
            )}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progress.isComplete ? "bg-emerald-600" : "bg-teal-700"
              }`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Interactive Checklist (supports left-to-right swipe to nest sub-checklist) */}
      {note.checklist.length > 0 && (
        <ul className="mt-2.5 space-y-1.5">
          {note.checklist.map((item, idx) => (
            <CardChecklistRow
              key={item.id}
              item={item}
              canIndent={idx > 0}
              compact={compact}
              isReadOnly={!canMutate}
              onToggle={() => onToggleChecklist(note.id, item.id)}
              onChangeIndent={(indent) =>
                onSetChecklistIndent(note.id, item.id, indent)
              }
            />
          ))}
        </ul>
      )}

      {/* Focus / Pomodoro Timer (4G) */}
      {showTimer && <PomodoroChip onClose={() => setShowTimer(false)} />}

      {/* Metadata Badges (Due, Assignee, Column, Tags) */}
      {(due || note.assignee || showColumnBadge || note.tags.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {showColumnBadge && currentCol && (
            <span className="inline-flex items-center rounded-md border border-slate-900/15 bg-white/65 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-800">
              {currentCol.title}
            </span>
          )}
          {due && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                due.overdue
                  ? "border-rose-400/80 bg-rose-100/90 text-rose-900"
                  : "border-slate-900/15 bg-black/8 text-slate-900"
              }`}
            >
              <CalendarClock className="h-3 w-3 shrink-0" />
              {due.text}
            </span>
          )}
          {note.assignee && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 bg-white/60 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
              <User className="h-2.5 w-2.5" />
              {note.assignee}
            </span>
          )}
          {note.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-full border border-slate-900/12 bg-black/6 px-2 py-0.5 text-[11px] font-semibold text-slate-800"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Card Footer Actions */}
      {!isReadOnly && (
        <div className="mt-2.5 pt-2 border-t border-black/8 flex items-center justify-between gap-1 relative">
          <div className="flex items-center gap-1">
            {/* Color quick-swap */}
            <button
              type="button"
              disabled={isLocked}
              onClick={() => {
                setShowColorPicker((v) => !v);
                setShowActionMenu(false);
              }}
              aria-label="Change note color"
              title="Change color"
              className="rounded-lg p-1.5 text-slate-700 hover:bg-black/8 hover:text-slate-900 disabled:opacity-40 active:scale-95 transition"
            >
              <Palette className="h-3.5 w-3.5" />
            </button>

            {/* Edit button */}
            <button
              type="button"
              disabled={isLocked}
              onClick={() => onEdit(note)}
              aria-label="Edit note"
              title={isLocked ? "Unlock note to edit" : "Edit note"}
              className="rounded-lg p-1.5 text-slate-700 hover:bg-black/8 hover:text-slate-900 disabled:opacity-40 active:scale-95 transition"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>

            {/* Quick Pomodoro Focus Timer Toggle */}
            <button
              type="button"
              onClick={() => setShowTimer((v) => !v)}
              aria-label="Toggle 25-minute focus timer"
              title="Focus timer (25:00)"
              className={`rounded-lg p-1.5 transition active:scale-95 ${
                showTimer
                  ? "bg-teal-700/15 text-teal-900"
                  : "text-slate-700 hover:bg-black/8 hover:text-slate-900"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Move to / Archive / Trash Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowActionMenu((v) => !v);
                setShowColorPicker(false);
              }}
              aria-label="More note actions and Move to"
              title="Move to... / Archive / Delete"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-black/8 hover:text-slate-900 active:scale-95 transition"
            >
              <span className="sm:hidden">Move</span>
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>

            {showActionMenu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setShowActionMenu(false)}
                />
                <div className="absolute right-0 bottom-8 z-30 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs text-slate-800">
                  {columns.length > 1 && !isLocked && (
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Move to column
                    </div>
                  )}
                  {!isLocked &&
                    columns.map((col) => {
                      const isCurrent = col.id === note.columnId;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          disabled={isCurrent}
                          onClick={() => {
                            onMoveToColumn(note.id, col.id);
                            setShowActionMenu(false);
                          }}
                          className="w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-left font-medium hover:bg-slate-100 disabled:opacity-45"
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <MoveRight className="h-3 w-3 text-teal-700" />
                            {col.title}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] text-slate-400">
                              Here
                            </span>
                          )}
                        </button>
                      );
                    })}
                  {!isLocked && columns.length > 1 && (
                    <div className="my-1 border-t border-slate-100" />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onToggleLock(note.id);
                      setShowActionMenu(false);
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {isLocked ? (
                      <>
                        <Unlock className="h-3.5 w-3.5 text-teal-700" />
                        Unlock note
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        Lock note
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicate(note.id);
                      setShowActionMenu(false);
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                    Duplicate note
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveTemplate(note.id);
                      setShowActionMenu(false);
                    }}
                    className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-slate-500" />
                    Save as template
                  </button>
                  {note.checklist.length > 0 && !isLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetChecklist(note.id);
                        setShowActionMenu(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                      Reset checklist
                    </button>
                  )}
                  {!isLocked && (
                    <>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={() => {
                          onArchive(note.id);
                          setShowActionMenu(false);
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Archive className="h-3.5 w-3.5 text-slate-500" />
                        Archive note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onTrash(note.id);
                          setShowActionMenu(false);
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Move to Trash
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Inline Color Swatch Popover */}
          {showColorPicker && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setShowColorPicker(false)}
              />
              <div className="absolute left-0 bottom-8 z-30 flex w-[196px] flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                {STICKY_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onChangeColor(note.id, c.id);
                      setShowColorPicker(false);
                    }}
                    aria-label={c.label}
                    className={`h-6 w-6 rounded-full border transition hover:scale-110 ${
                      note.color === c.id
                        ? "border-slate-900 ring-2 ring-teal-700 ring-offset-1"
                        : "border-slate-300"
                    }`}
                    style={{ backgroundColor: c.swatch }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </article>
  );
}
