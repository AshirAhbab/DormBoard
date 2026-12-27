import type { NoteItem, StickyColor } from "@/types/dormboard";

export function getBasePath(): string {
  const raw = process.env.NEXT_PUBLIC_BASE_PATH?.trim() ?? "";
  if (!raw || raw === "/") return "";
  return `/${raw.replace(/^\/+|\/+$/g, "")}`;
}

export function withBasePath(path: string): string {
  const base = getBasePath();
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${base}${clean}`;
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function getUtf16ByteSize(value: string): number {
  return value.length * 2;
}

export function normalizeTag(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^#+/, "")
    .replace(/[^a-z0-9_-]/g, "");
  return cleaned ? `#${cleaned}` : "";
}

export function parseTagsInput(raw: string): string[] {
  const parts = raw
    .split(/[\s,]+/)
    .map(normalizeTag)
    .filter(Boolean);
  return Array.from(new Set(parts));
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

export function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isDueToday(dueDateISO?: string, todayISO = getLocalTodayISO()): boolean {
  if (!dueDateISO) return false;
  return dueDateISO.slice(0, 10) === todayISO;
}

export function isOverdue(dueDateISO?: string, todayISO = getLocalTodayISO()): boolean {
  if (!dueDateISO) return false;
  const normalized = dueDateISO.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) && normalized < todayISO;
}

export function getNoteProgress(note: Pick<NoteItem, "checklist">): {
  done: number;
  total: number;
  percent: number;
  isComplete: boolean;
} {
  const total = note.checklist.length;
  if (total === 0) {
    return { done: 0, total: 0, percent: 0, isComplete: false };
  }
  const done = note.checklist.filter((c) => c.done).length;
  const percent = Math.round((done / total) * 100);
  return { done, total, percent, isComplete: done === total };
}

export function formatDueSummary(dueLabel?: string, dueDateISO?: string): {
  text: string;
  overdue: boolean;
  dueToday: boolean;
} | null {
  if (dueDateISO) {
    const parsed = new Date(`${dueDateISO}T23:59:59`);
    if (!Number.isNaN(parsed.getTime())) {
      const todayISO = getLocalTodayISO();
      const overdue = isOverdue(dueDateISO, todayISO);
      const dueToday = isDueToday(dueDateISO, todayISO);
      const display =
        dueLabel?.trim() ||
        parsed.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        });
      return { text: display, overdue, dueToday };
    }
  }
  if (dueLabel?.trim()) {
    return { text: dueLabel.trim(), overdue: false, dueToday: false };
  }
  return null;
}

export const STICKY_COLORS: {
  id: StickyColor;
  label: string;
  bg: string;
  border: string;
  swatch: string;
  pinColor: string;
  dotColor: string;
}[] = [
  {
    id: "yellow",
    label: "Butter Yellow",
    bg: "#FEF3A7",
    border: "#E9D66B",
    swatch: "#FDE047",
    pinColor: "#D97706",
    dotColor: "#CA8A04",
  },
  {
    id: "mint",
    label: "Sage Mint",
    bg: "#C9F4DA",
    border: "#8FE0B0",
    swatch: "#86EFAC",
    pinColor: "#0D9488",
    dotColor: "#059669",
  },
  {
    id: "coral",
    label: "Warm Coral",
    bg: "#FFC8BD",
    border: "#F39D8D",
    swatch: "#FCA5A5",
    pinColor: "#DC2626",
    dotColor: "#E11D48",
  },
  {
    id: "lavender",
    label: "Soft Lavender",
    bg: "#E3D6FF",
    border: "#C3ADF5",
    swatch: "#C4B5FD",
    pinColor: "#7C3AED",
    dotColor: "#7C3AED",
  },
  {
    id: "sky",
    label: "Sky Blue",
    bg: "#C8E6FF",
    border: "#93CAFA",
    swatch: "#93C5FD",
    pinColor: "#2563EB",
    dotColor: "#0284C7",
  },
  {
    id: "peach",
    label: "Warm Peach",
    bg: "#FFE0C2",
    border: "#F3BE8E",
    swatch: "#FDBA74",
    pinColor: "#EA580C",
    dotColor: "#EA580C",
  },
  {
    id: "rose",
    label: "Blush Rose",
    bg: "#FFD6E7",
    border: "#F2A8C6",
    swatch: "#F9A8D4",
    pinColor: "#DB2777",
    dotColor: "#DB2777",
  },
  {
    id: "lemon",
    label: "Citrus Lime",
    bg: "#ECFCB0",
    border: "#C7E46E",
    swatch: "#D9F99D",
    pinColor: "#65A30D",
    dotColor: "#65A30D",
  },
  {
    id: "teal",
    label: "Seafoam Teal",
    bg: "#BCEEE8",
    border: "#7ED3C8",
    swatch: "#5EEAD4",
    pinColor: "#0F766E",
    dotColor: "#0D9488",
  },
  {
    id: "periwinkle",
    label: "Periwinkle",
    bg: "#D6DEFF",
    border: "#A5B5F5",
    swatch: "#A5B4FC",
    pinColor: "#4F46E5",
    dotColor: "#4F46E5",
  },
  {
    id: "sand",
    label: "Warm Sand",
    bg: "#F3E7D3",
    border: "#D8C4A4",
    swatch: "#E7D3B5",
    pinColor: "#B45309",
    dotColor: "#B45309",
  },
  {
    id: "cream",
    label: "Ivory Paper",
    bg: "#FFFDF2",
    border: "#E2DCC5",
    swatch: "#FEF9C3",
    pinColor: "#475569",
    dotColor: "#64748B",
  },
];

export const TAG_DOT_COLORS = [
  "#0D9488",
  "#D97706",
  "#7C3AED",
  "#DB2777",
  "#E11D48",
  "#0284C7",
];

export function getTagDotColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
  }
  return TAG_DOT_COLORS[hash % TAG_DOT_COLORS.length];
}
