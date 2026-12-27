"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { AI_DEMO_JSON, buildAiPrompt, parseAiNotesJson } from "@/lib/aiImport";
import type { BoardItem, NoteItem } from "@/types/dormboard";

interface AiImportModalProps {
  open: boolean;
  board: BoardItem;
  onClose: () => void;
  onImportNotes: (notes: NoteItem[]) => void;
}

export function AiImportModal({
  open,
  board,
  onClose,
  onImportNotes,
}: AiImportModalProps) {
  const [rawJson, setRawJson] = useState("");
  const [targetColumnId, setTargetColumnId] = useState(
    board.columns[0]?.id ?? ""
  );
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewResult = useMemo(() => {
    if (!rawJson.trim()) {
      return { notes: [] as NoteItem[], error: null as string | null };
    }
    try {
      const notes = parseAiNotesJson(
        rawJson,
        board,
        targetColumnId || board.columns[0]?.id
      );
      return { notes, error: null as string | null };
    } catch (err) {
      return {
        notes: [] as NoteItem[],
        error: err instanceof Error ? err.message : "Invalid JSON",
      };
    }
  }, [rawJson, board, targetColumnId]);

  if (!open) return null;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildAiPrompt(board));
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawJson(text);
    e.target.value = "";
  };

  const handlePinNotes = () => {
    if (previewResult.notes.length === 0) return;
    onImportNotes(previewResult.notes);
    setRawJson("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="AI JSON Note Import"
    >
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-700" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                AI Quick-Import (JSON)
              </h2>
              <p className="text-[11px] text-slate-500">
                Turn rough text from any free AI chat into sticky notes — zero
                API key required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI import modal"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Step 1: Copy AI Prompt + Demo JSON Example */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-teal-950">
                Step 1 · Copy Prompt &amp; Example JSON for Your AI
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRawJson(AI_DEMO_JSON)}
                  className="inline-flex items-center gap-1 rounded-xl border border-teal-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 active:scale-[0.99] transition"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Try Demo JSON
                </button>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 active:scale-[0.99] transition"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Prompt + Demo Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy AI Prompt
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="text-[11px] leading-relaxed text-teal-950 space-y-1">
              <p>
                <strong>How it works:</strong> Click{" "}
                <strong>Copy AI Prompt</strong> (it automatically includes the
                full field guide &amp; demo JSON below). Paste it into ChatGPT,
                Gemini, or Claude, replace{" "}
                <code className="rounded bg-teal-900/10 px-1 font-mono">
                  [PASTE YOUR ROUGH NOTES...]
                </code>{" "}
                with your tasks, and paste the JSON response into Step 2.
              </p>
              <p className="text-teal-900/90">
                Supports single note objects, arrays, or{" "}
                <code className="rounded bg-teal-900/10 px-1 font-mono">
                  {`{ "notes": [...] }`}
                </code>{" "}
                with checklists, sub-checklists, due dates, colors, tags, and
                badges.
              </p>
            </div>

            <details className="rounded-xl border border-teal-200/80 bg-white/90 px-3 py-2 text-[11px]">
              <summary className="cursor-pointer font-semibold text-teal-950 select-none">
                View Demo JSON Format (included when you click Copy AI Prompt)
              </summary>
              <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-slate-900 p-2.5 font-mono text-[10px] leading-relaxed text-slate-100">
                {AI_DEMO_JSON}
              </pre>
            </details>
          </div>

          {/* Step 2: Target Column + Paste / Upload JSON */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                Step 2 · Paste or Upload AI JSON
              </span>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Default column for imported notes"
                  value={targetColumnId}
                  onChange={(e) => setTargetColumnId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#FAF7F2] px-2.5 py-1 text-xs font-semibold text-slate-800"
                >
                  {board.columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      Column: {c.title}
                    </option>
                  ))}
                </select>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  File
                </button>
              </div>
            </div>

            <textarea
              rows={6}
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              placeholder='Paste AI output here (```json { "notes": [ ... ] } ``` or a single note object { "title": "...", ... })'
              className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/50 p-3 font-mono text-[11px] text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />

            {previewResult.error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{previewResult.error}</span>
              </div>
            )}

            {previewResult.notes.length > 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 space-y-2">
                <div className="text-xs font-bold text-emerald-950">
                  Ready to pin {previewResult.notes.length} sticky note(s) to{" "}
                  {board.icon} {board.name}:
                </div>
                <ul className="space-y-1 max-h-36 overflow-y-auto">
                  {previewResult.notes.map((n) => (
                    <li
                      key={n.id}
                      className="flex items-center justify-between gap-2 text-xs text-emerald-900"
                    >
                      <span className="truncate font-semibold">
                        {n.emoji ? `${n.emoji} ` : ""}
                        {n.title}
                      </span>
                      <span className="shrink-0 text-[11px] text-emerald-700">
                        {n.checklist.length} tasks · {n.color}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={previewResult.notes.length === 0}
                onClick={handlePinNotes}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-45 active:scale-[0.99] transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Pin {previewResult.notes.length || ""} Note
                {previewResult.notes.length === 1 ? "" : "s"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
