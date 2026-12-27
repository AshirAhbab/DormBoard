"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Link2, ShieldAlert, X } from "lucide-react";
import { encodeBoardSnapshot } from "@/lib/share";
import type { BoardItem, NoteItem } from "@/types/dormboard";

interface ShareSnapshotModalProps {
  open: boolean;
  board: BoardItem;
  notes: NoteItem[];
  onClose: () => void;
}

export function ShareSnapshotModal({
  open,
  board,
  notes,
  onClose,
}: ShareSnapshotModalProps) {
  const [copied, setCopied] = useState(false);

  const snapshot = useMemo(() => {
    if (!open) return null;
    return encodeBoardSnapshot(board, notes);
  }, [open, board, notes]);

  if (!open || !snapshot) return null;

  const fullUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}${snapshot.hash}`
      : snapshot.hash;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: user can manually select the input
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Share Read-Only Board Snapshot"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">
              Roommate Handoff Link
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs leading-relaxed text-slate-700">
            Generate a zero-backend read-only URL snapshot of{" "}
            <strong className="text-slate-900">
              {board.icon} {board.name}
            </strong>{" "}
            using the URL hash (<code className="font-mono">#board=...</code>).
            Roommates can view it or save a copy to their own browser.
          </p>

          {/* Privacy Warning */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <p className="font-bold">Privacy Warning</p>
              <p className="leading-snug mt-0.5">
                All active notes on this board are embedded inside the link
                itself. Anyone you send it to can read them—never share
                passwords, room lock PINs, or private IDs.
              </p>
            </div>
          </div>

          {/* URL Length Warning */}
          {snapshot.lengthStatus !== "ok" && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <p className="font-bold">
                  Long Link ({fullUrl.length.toLocaleString()} chars)
                </p>
                <p className="leading-snug mt-0.5">
                  Some chat apps truncate URLs over 2,000–4,000 characters. For
                  large boards, use <strong>Export JSON Backup</strong> instead.
                </p>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
              <span>Shareable Snapshot URL</span>
              <span className="font-mono">
                {fullUrl.length.toLocaleString()} chars
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={fullUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-700 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 active:scale-[0.99] transition"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
