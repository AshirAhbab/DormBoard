"use client";

import { AlertTriangle, CheckCircle2, Copy, Eye, Info, RotateCcw, X } from "lucide-react";
import type { ToastMessage } from "@/hooks/useDormBoard";

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  onUndo: () => void;
}

export function ToastBanner({ toast, onDismiss, onUndo }: ToastBannerProps) {
  if (!toast) return null;

  const toneClasses = {
    info: "bg-slate-900 text-white border-slate-700",
    success: "bg-teal-900 text-white border-teal-700",
    warning: "bg-amber-900 text-amber-50 border-amber-700",
    error: "bg-rose-900 text-rose-50 border-rose-700",
  }[toast.type];

  const Icon =
    toast.type === "success"
      ? CheckCircle2
      : toast.type === "warning" || toast.type === "error"
      ? AlertTriangle
      : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-xl ${toneClasses} max-w-[92vw]`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="text-sm font-medium truncate">{toast.message}</span>
      {toast.canUndo && (
        <button
          type="button"
          onClick={() => {
            onUndo();
            onDismiss();
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold hover:bg-white/25 active:scale-[0.99] transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Undo
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 text-white/75 hover:text-white hover:bg-white/10 transition"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

interface QuotaWarningBannerProps {
  visible: boolean;
  percentUsed: number;
  errorMessage?: string | null;
  onExportClick: () => void;
  onDismiss: () => void;
}

export function QuotaWarningBanner({
  visible,
  percentUsed,
  errorMessage,
  onExportClick,
  onDismiss,
}: QuotaWarningBannerProps) {
  if (!visible && !errorMessage) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800"
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
        <span className="font-medium">
          {errorMessage ??
            `Browser storage is ${percentUsed}% full. Export a JSON backup and archive or empty Trash to stay safe.`}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onExportClick}
          className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white hover:bg-rose-800 active:scale-[0.99] transition"
        >
          Export Backup
        </button>
        {!errorMessage && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss quota warning"
            className="rounded-lg p-1 hover:bg-rose-200/60 transition"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

interface SharedSnapshotBannerProps {
  boardName: string;
  exportedAt: string;
  onSaveCopy: () => void;
  onExit: () => void;
}

export function SharedSnapshotBanner({
  boardName,
  exportedAt,
  onSaveCopy,
  onExit,
}: SharedSnapshotBannerProps) {
  const formattedDate = new Date(exportedAt).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
      <div className="flex items-center gap-2 min-w-0">
        <Eye className="h-4 w-4 shrink-0 text-amber-700" />
        <span className="font-semibold">
          Read-Only Shared Snapshot: &ldquo;{boardName}&rdquo;
        </span>
        <span className="hidden sm:inline text-amber-800">
          (shared {formattedDate} · your local boards are untouched)
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSaveCopy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-800 active:scale-[0.99] transition"
        >
          <Copy className="h-3.5 w-3.5" />
          Save Copy to My Boards
        </button>
        <button
          type="button"
          onClick={onExit}
          className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 active:scale-[0.99] transition"
        >
          Exit Preview
        </button>
      </div>
    </div>
  );
}
