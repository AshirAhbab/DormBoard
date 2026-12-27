"use client";

import { STICKY_COLORS, formatDueSummary } from "@/lib/utils";
import type { NoteItem } from "@/types/dormboard";
import { CalendarClock, Check } from "lucide-react";

interface DragOverlayCardProps {
  note: NoteItem;
}

export function DragOverlayCard({ note }: DragOverlayCardProps) {
  const palette =
    STICKY_COLORS.find((c) => c.id === note.color) ?? STICKY_COLORS[0];
  const due = formatDueSummary(note.dueLabel, note.dueDateISO);

  return (
    <div
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
      className="w-64 sm:w-72 rotate-2 rounded-xl border p-4 shadow-2xl ring-2 ring-teal-700/40 pointer-events-none"
    >
      <div className="font-bold text-sm text-slate-900">
        {note.emoji ? <span className="mr-1.5">{note.emoji}</span> : null}
        {note.title}
      </div>
      {note.checklist.length > 0 && (
        <ul className="mt-2 space-y-1">
          {note.checklist.slice(0, 3).map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-1.5 text-xs text-slate-800"
            >
              <span
                className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${
                  item.done
                    ? "border-teal-700 bg-teal-700 text-white"
                    : "border-slate-600 bg-white/75"
                }`}
              >
                {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span className={item.done ? "line-through text-slate-500" : ""}>
                {item.text}
              </span>
            </li>
          ))}
        </ul>
      )}
      {due && (
        <div className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-black/8 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
          <CalendarClock className="h-3 w-3" />
          {due.text}
        </div>
      )}
    </div>
  );
}
