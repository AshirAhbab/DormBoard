"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  RotateCcw,
  Upload,
  X,
} from "lucide-react";
import { PrivacyBadge } from "@/components/ui/PrivacyBadge";
import type { DormBoardStateV1, StorageStats } from "@/types/dormboard";

interface ImportExportModalProps {
  open: boolean;
  state: DormBoardStateV1;
  storageStats: StorageStats;
  onClose: () => void;
  onImport: (rawJson: string, mode: "merge" | "replace") => void;
  onResetDemo: () => void;
}

export function ImportExportModal({
  open,
  state,
  storageStats,
  onClose,
  onImport,
  onResetDemo,
}: ImportExportModalProps) {
  const [importMode, setImportMode] = useState<"merge" | "replace">(() =>
    state.notes.length === 0 ? "replace" : "merge"
  );
  const [pasteJson, setPasteJson] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleDownloadJson = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `dormboard-backup-${dateStamp}.json`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const runImport = (text: string) => {
    setError(null);
    try {
      onImport(text, importMode);
      setPasteJson("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid JSON backup file. Please verify the format."
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    runImport(text);
    e.target.value = "";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Backup, Import, and Export"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Backup &amp; Portability
            </h2>
            <p className="text-[11px] text-slate-500">
              Local storage used: {storageStats.formatted} ({storageStats.percentOfQuota}% of quota)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <PrivacyBadge />

          {/* Export Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">
              Export JSON Backup
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Download all {state.boards.length} boards and {state.notes.length}{" "}
              notes (including archive/trash) to move to another device or keep a
              safe copy.
            </p>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 active:scale-[0.99] transition"
            >
              <Download className="h-4 w-4" />
              Download JSON Backup
            </button>
          </div>

          {/* Import Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Import JSON Backup
              </h3>
              <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF7F2] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setImportMode("replace")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    importMode === "replace"
                      ? "bg-white text-teal-800 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Restore All
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode("merge")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    importMode === "merge"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Merge
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-[#FAF7F2]/60 py-3 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:bg-teal-50/40 transition"
            >
              <Upload className="h-4 w-4 text-teal-700" />
              Choose .json Backup File
            </button>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Or paste backup JSON directly:
              </label>
              <textarea
                rows={3}
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                placeholder='{"version": 1, "boards": [...], "notes": [...]}'
                className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/50 p-2.5 font-mono text-[11px] text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
              {pasteJson.trim() && (
                <button
                  type="button"
                  onClick={() => runImport(pasteJson)}
                  className="mt-2 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Validate &amp; {importMode === "merge" ? "Merge" : "Replace"}
                </button>
              )}
            </div>
          </div>

          {/* Clear All / Start Fresh */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xs font-bold text-amber-950">
                Clear All Data
              </h3>
              <p className="text-[11px] text-amber-900/80">
                Remove all boards and notes to start with a clean empty board (you can Undo right after).
              </p>
            </div>
            {confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmReset(false);
                  onClose();
                }}
                className="shrink-0 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
              >
                Confirm Clear
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Empty
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
