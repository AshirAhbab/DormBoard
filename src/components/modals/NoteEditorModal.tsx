"use client";

import { useState } from "react";
import {
  Award,
  CornerDownRight,
  Lock,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Unlock,
  X,
} from "lucide-react";
import { useSwipeIndent } from "@/hooks/useSwipeIndent";
import { BUILTIN_TEMPLATES } from "@/lib/aiImport";
import { STICKY_COLORS, createId, parseTagsInput } from "@/lib/utils";
import type { NoteDraftInput } from "@/hooks/useDormBoard";
import type {
  ChecklistItem,
  ColumnItem,
  CompletionBadge,
  NoteItem,
  NoteTemplate,
  PinStyle,
  StickyColor,
} from "@/types/dormboard";

interface NoteEditorModalProps {
  open: boolean;
  editingNote: NoteItem | null;
  defaultColumnId?: string;
  columns: ColumnItem[];
  templates?: NoteTemplate[];
  onDeleteTemplate?: (templateId: string) => void;
  onClose: () => void;
  onSave: (draft: NoteDraftInput, editingId?: string) => void;
  onTrash?: (noteId: string) => void;
}

const BADGE_PRESETS: CompletionBadge[] = [
  { emoji: "✅", label: "Completed" },
  { emoji: "🔥", label: "Crushed It" },
  { emoji: "🚀", label: "Shipped" },
  { emoji: "⭐", label: "Done" },
];

const EMOJI_PRESETS = [
  "📌",
  "📚",
  "🧹",
  "🍕",
  "🎒",
  "🛒",
  "💻",
  "📦",
  "⚡",
  "📝",
  "🔥",
  "🚀",
  "🎯",
  "⏰",
  "💡",
  "✅",
  "🏆",
  "💰",
  "🧪",
  "🎨",
  "📱",
  "🏠",
  "🛠️",
  "📅",
  "🧠",
  "🎧",
  "☕",
  "🏋️",
  "✈️",
  "🔒",
];

function EditorChecklistRow({
  item,
  canIndent,
  onToggleDone,
  onChangeText,
  onChangeIndent,
  onRemove,
}: {
  item: ChecklistItem;
  canIndent: boolean;
  onToggleDone: () => void;
  onChangeText: (text: string) => void;
  onChangeIndent: (indent: 0 | 1) => void;
  onRemove: () => void;
}) {
  const isIndented = item.indent === 1 && canIndent;
  const { offsetX, handlers } = useSwipeIndent({
    canIndent,
    isIndented,
    onChangeIndent,
  });

  return (
    <div
      {...handlers}
      style={
        offsetX !== 0
          ? { transform: `translateX(${offsetX}px)` }
          : undefined
      }
      className={`flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 touch-pan-y transition-transform duration-75 ${
        isIndented ? "ml-6 border-l-4 border-l-teal-600/70 bg-teal-50/25" : ""
      }`}
    >
      <input
        type="checkbox"
        checked={item.done}
        onChange={onToggleDone}
        className="h-4 w-4 accent-teal-700"
      />
      <input
        type="text"
        value={item.text}
        onChange={(e) => onChangeText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Tab" && !e.shiftKey && canIndent) {
            e.preventDefault();
            onChangeIndent(1);
          } else if (e.key === "Tab" && e.shiftKey && isIndented) {
            e.preventDefault();
            onChangeIndent(0);
          }
        }}
        className="flex-1 bg-transparent text-xs text-slate-900 focus:outline-none"
      />
      {canIndent && (
        <button
          type="button"
          onClick={() => onChangeIndent(isIndented ? 0 : 1)}
          title={
            isIndented
              ? "Swipe left or Shift+Tab to make main item"
              : "Swipe right or Tab to make sub-checklist"
          }
          aria-label={isIndented ? "Promote to main checklist" : "Nest as sub-checklist"}
          className={`rounded p-1 transition ${
            isIndented
              ? "text-teal-700 bg-teal-50 hover:bg-teal-100"
              : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          }`}
        >
          {isIndented ? (
            <Undo2 className="h-3.5 w-3.5" />
          ) : (
            <CornerDownRight className="h-3.5 w-3.5" />
          )}
        </button>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove item"
        className="rounded p-1 text-slate-400 hover:text-rose-600"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function NoteEditorModal({
  open,
  editingNote,
  defaultColumnId,
  columns,
  templates = [],
  onDeleteTemplate,
  onClose,
  onSave,
  onTrash,
}: NoteEditorModalProps) {
  const [title, setTitle] = useState(editingNote?.title ?? "");
  const [emoji, setEmoji] = useState(editingNote?.emoji ?? "📌");
  const [body, setBody] = useState(editingNote?.body ?? "");
  const [color, setColor] = useState<StickyColor>(editingNote?.color ?? "yellow");
  const [pinStyle, setPinStyle] = useState<PinStyle>(editingNote?.pinStyle ?? "pin");
  const [columnId, setColumnId] = useState(
    editingNote?.columnId ?? defaultColumnId ?? columns[0]?.id ?? ""
  );
  const [tagsRaw, setTagsRaw] = useState(editingNote?.tags.join(" ") ?? "");
  const [dueLabel, setDueLabel] = useState(editingNote?.dueLabel ?? "");
  const [dueDateISO, setDueDateISO] = useState(editingNote?.dueDateISO ?? "");
  const [assignee, setAssignee] = useState(editingNote?.assignee ?? "");
  const [starred, setStarred] = useState(editingNote?.starred ?? false);
  const [locked, setLocked] = useState(editingNote?.locked ?? false);
  const [badgeEmoji, setBadgeEmoji] = useState(
    editingNote?.completionBadge?.emoji ?? "✅"
  );
  const [badgeLabel, setBadgeLabel] = useState(
    editingNote?.completionBadge?.label ?? ""
  );
  const [checklist, setChecklist] = useState<ChecklistItem[]>(
    editingNote?.checklist ?? []
  );
  const [newCheckItem, setNewCheckItem] = useState("");
  const [newCheckIndent, setNewCheckIndent] = useState<0 | 1>(0);
  const [error, setError] = useState<string | null>(null);

  const canNewItemBeSub = checklist.length > 0;
  const effectiveNewIndent: 0 | 1 = canNewItemBeSub ? newCheckIndent : 0;

  const { offsetX: newOffsetX, handlers: newSwipeHandlers } = useSwipeIndent({
    canIndent: canNewItemBeSub,
    isIndented: effectiveNewIndent === 1,
    onChangeIndent: setNewCheckIndent,
  });

  if (!open) return null;

  const handleAddChecklistItem = () => {
    const trimmed = newCheckItem.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      {
        id: createId("chk"),
        text: trimmed,
        done: false,
        indent: prev.length > 0 ? effectiveNewIndent : 0,
      },
    ]);
    setNewCheckItem("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please give your sticky note a title.");
      return;
    }

    const pendingChecklist = newCheckItem.trim()
      ? [
          ...checklist,
          {
            id: createId("chk"),
            text: newCheckItem.trim(),
            done: false,
            indent: checklist.length > 0 ? effectiveNewIndent : (0 as const),
          },
        ]
      : checklist;

    onSave(
      {
        columnId,
        title: title.trim(),
        emoji: emoji.trim() || undefined,
        body: body.trim() || undefined,
        color,
        pinStyle,
        checklist: pendingChecklist,
        tags: parseTagsInput(tagsRaw),
        dueLabel: dueLabel.trim() || undefined,
        dueDateISO: dueDateISO.trim() || undefined,
        assignee: assignee.trim() || undefined,
        starred,
        locked,
        completionBadge: badgeLabel.trim()
          ? {
              emoji: badgeEmoji.trim() || "✅",
              label: badgeLabel.trim(),
            }
          : undefined,
      },
      editingNote?.id
    );
    onClose();
  };

  const applyTemplate = (tpl: NoteTemplate) => {
    setTitle(tpl.name);
    setEmoji(tpl.emoji ?? "📌");
    setBody(tpl.body ?? "");
    setColor(tpl.color);
    setPinStyle(tpl.pinStyle);
    setTagsRaw(tpl.tags.join(" "));
    setBadgeEmoji(tpl.completionBadge?.emoji ?? "✅");
    setBadgeLabel(tpl.completionBadge?.label ?? "");
    setChecklist(
      tpl.checklist.map((c, idx) => ({
        id: createId("chk"),
        text: c.text,
        done: false,
        indent: idx > 0 && c.indent === 1 ? 1 : 0,
      }))
    );
    setError(null);
  };

  const allTemplates: { tpl: NoteTemplate; custom: boolean }[] = [
    ...templates.map((tpl) => ({ tpl, custom: true })),
    ...BUILTIN_TEMPLATES.map((tpl) => ({ tpl, custom: false })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={editingNote ? "Edit Sticky Note" : "New Sticky Note"}
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur-sm">
          <h2 className="text-base font-bold text-slate-900">
            {editingNote ? "Edit Sticky Note" : "Pin a New Note"}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLocked((l) => !l)}
              aria-label={locked ? "Unlock note" : "Lock note"}
              title={locked ? "Locked (click to unlock)" : "Lock note"}
              className={`rounded-xl p-2 transition ${
                locked
                  ? "bg-slate-900 text-white"
                  : "text-slate-400 hover:bg-slate-100"
              }`}
            >
              {locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setStarred((s) => !s)}
              aria-label="Toggle star"
              className={`rounded-xl p-2 transition ${
                starred
                  ? "bg-amber-100 text-amber-600"
                  : "text-slate-400 hover:bg-slate-100"
              }`}
            >
              <Star className={`h-4 w-4 ${starred ? "fill-amber-500" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          {/* Quick Template Picker when creating a new note (4D) */}
          {!editingNote && allTemplates.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white/80 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                Start from Template
              </div>
              <div className="flex flex-wrap gap-1.5">
                {allTemplates.map(({ tpl, custom }) => (
                  <div
                    key={tpl.id}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:border-teal-600"
                  >
                    <button
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="px-2.5 py-1 hover:text-teal-900"
                    >
                      {tpl.emoji ? `${tpl.emoji} ` : ""}
                      {tpl.name}
                    </button>
                    {custom && onDeleteTemplate && (
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        aria-label={`Delete template ${tpl.name}`}
                        className="pr-2 text-slate-400 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Emoji + Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Title &amp; Emoji
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={emoji}
                onChange={(e) => setEmoji(e.target.value)}
                aria-label="Note emoji"
                maxLength={4}
                className="w-12 text-center rounded-xl border border-slate-200 bg-white py-2 text-base focus:border-teal-600 focus:outline-none"
              />
              <input
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="e.g., CS 301 Lab Assignment"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {EMOJI_PRESETS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`rounded-lg px-2 py-0.5 text-sm transition ${
                    emoji === em
                      ? "bg-amber-200/80 ring-1 ring-amber-500"
                      : "hover:bg-slate-200/60"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Paper Color & Pin Accent */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sticky Color
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {STICKY_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    title={c.label}
                    aria-label={c.label}
                    className={`h-7 w-7 rounded-full border transition ${
                      color === c.id
                        ? "border-slate-900 ring-2 ring-teal-700 ring-offset-2 scale-105"
                        : "border-slate-400/50 hover:scale-105"
                    }`}
                    style={{ backgroundColor: c.swatch }}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pin / Tape Accent
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                {(["pin", "tape", "clip"] as PinStyle[]).map((styleOption) => (
                  <button
                    key={styleOption}
                    type="button"
                    onClick={() => setPinStyle(styleOption)}
                    className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition ${
                      pinStyle === styleOption
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {styleOption}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Column & Assignee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Column / Status
              </label>
              <select
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Roommate / Label (optional)
              </label>
              <input
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="e.g., Alex"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Body Note (with Markdown support) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Quick Note (optional)
              </label>
              <span className="text-[10px] text-slate-500">
                Supports **bold**, *italic*, `code`, links &amp; - bullets
              </span>
            </div>
            <textarea
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Collecting $8 each · **Bring sodas!**"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* Checklist Builder */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Checklist Items
              </label>
              <span className="text-[10px] text-slate-500">
                Swipe → (or Tab) below first item for sub-checklist
              </span>
            </div>
            <div className="space-y-1.5">
              {checklist.map((item, idx) => (
                <EditorChecklistRow
                  key={item.id}
                  item={item}
                  canIndent={idx > 0}
                  onToggleDone={() =>
                    setChecklist((prev) =>
                      prev.map((c) =>
                        c.id === item.id ? { ...c, done: !c.done } : c
                      )
                    )
                  }
                  onChangeText={(text) =>
                    setChecklist((prev) =>
                      prev.map((c) =>
                        c.id === item.id ? { ...c, text } : c
                      )
                    )
                  }
                  onChangeIndent={(indent) =>
                    setChecklist((prev) =>
                      prev.map((c, i) =>
                        c.id === item.id
                          ? { ...c, indent: i === 0 ? 0 : indent }
                          : c
                      )
                    )
                  }
                  onRemove={() =>
                    setChecklist((prev) => {
                      const next = prev.filter((c) => c.id !== item.id);
                      if (next.length > 0 && next[0].indent === 1) {
                        next[0] = { ...next[0], indent: 0 };
                      }
                      return next;
                    })
                  }
                />
              ))}
              <div
                {...newSwipeHandlers}
                style={
                  newOffsetX !== 0
                    ? { transform: `translateX(${newOffsetX}px)` }
                    : undefined
                }
                className={`flex gap-2 touch-pan-y transition-transform duration-75 ${
                  effectiveNewIndent === 1 ? "pl-6" : ""
                }`}
              >
                <input
                  type="text"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddChecklistItem();
                    } else if (e.key === "Tab" && !e.shiftKey && canNewItemBeSub) {
                      e.preventDefault();
                      setNewCheckIndent(1);
                    } else if (e.key === "Tab" && e.shiftKey && effectiveNewIndent === 1) {
                      e.preventDefault();
                      setNewCheckIndent(0);
                    }
                  }}
                  placeholder={
                    effectiveNewIndent === 1
                      ? "Add sub-checklist item..."
                      : "Add checklist task..."
                  }
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
                {canNewItemBeSub && (
                  <button
                    type="button"
                    onClick={() =>
                      setNewCheckIndent((v) => (v === 1 ? 0 : 1))
                    }
                    title={
                      effectiveNewIndent === 1
                        ? "Make main checklist item"
                        : "Make sub-checklist item"
                    }
                    className={`rounded-xl border px-2 py-1.5 text-xs transition ${
                      effectiveNewIndent === 1
                        ? "border-teal-600 bg-teal-50 text-teal-800"
                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <CornerDownRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Due Date + Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Due Badge Text
              </label>
              <input
                type="text"
                value={dueLabel}
                onChange={(e) => setDueLabel(e.target.value)}
                placeholder="e.g., Due: Friday, 6 PM"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Due Calendar Date (optional)
              </label>
              <input
                type="date"
                value={dueDateISO}
                onChange={(e) => setDueDateISO(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              #Tags (comma or space separated)
            </label>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="#room304 #academics #errands"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          {/* Custom Completion Badge (3A) */}
          <div className="rounded-2xl border border-slate-200 bg-white/80 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Award className="h-3.5 w-3.5 text-emerald-700" />
                Custom 100% Completion Badge (optional)
              </label>
              <div className="flex gap-1">
                {BADGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setBadgeEmoji(preset.emoji);
                      setBadgeLabel(preset.label);
                    }}
                    className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-emerald-600"
                  >
                    {preset.emoji} {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={badgeEmoji}
                onChange={(e) => setBadgeEmoji(e.target.value)}
                maxLength={4}
                aria-label="Completion badge emoji"
                className="w-11 text-center rounded-xl border border-slate-200 bg-white py-1.5 text-sm"
              />
              <input
                type="text"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                placeholder="Default: Completed (or enter custom text...)"
                maxLength={32}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            {editingNote && onTrash ? (
              <button
                type="button"
                onClick={() => {
                  onTrash(editingNote.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 active:scale-[0.99] transition"
              >
                {editingNote ? "Save Changes" : "Pin Note"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
