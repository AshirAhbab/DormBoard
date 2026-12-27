import { createInitialEmptyState } from "@/lib/seed";
import { createId, normalizeTag } from "@/lib/utils";
import type {
  BoardItem,
  BoardViewMode,
  ChecklistItem,
  ColumnItem,
  DormBoardStateV1,
  NoteItem,
  NoteStatus,
  PinStyle,
  StickyColor,
} from "@/types/dormboard";

const VALID_COLORS = new Set<StickyColor>([
  "yellow",
  "mint",
  "coral",
  "lavender",
  "sky",
  "peach",
]);

const VALID_PINS = new Set<PinStyle>(["pin", "tape", "clip"]);
const VALID_STATUSES = new Set<NoteStatus>(["active", "archived", "trashed"]);
const VALID_VIEWS = new Set<BoardViewMode>(["columns", "grid"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function sanitizeColumns(rawColumns: unknown): ColumnItem[] {
  if (!Array.isArray(rawColumns) || rawColumns.length === 0) {
    return [
      { id: createId("col"), title: "To Do", order: 0 },
      { id: createId("col"), title: "In Progress", order: 1 },
      { id: createId("col"), title: "Review", order: 2 },
    ];
  }
  const cols = rawColumns
    .filter(isRecord)
    .map((c, idx) => ({
      id: asString(c.id, createId("col")),
      title: asString(c.title, `Column ${idx + 1}`).trim() || `Column ${idx + 1}`,
      order: typeof c.order === "number" ? c.order : idx,
    }))
    .sort((a, b) => a.order - b.order)
    .map((c, idx) => ({ ...c, order: idx }));

  return cols.length > 0 ? cols : sanitizeColumns(undefined);
}

function sanitizeBoard(raw: unknown, idx: number): BoardItem | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const rawView = asString(raw.viewMode, "columns") as BoardViewMode;
  return {
    id: asString(raw.id, createId("board")),
    name: asString(raw.name, `Board ${idx + 1}`).trim() || `Board ${idx + 1}`,
    icon: asString(raw.icon, "📌") || "📌",
    subtitle: asString(raw.subtitle).trim() || undefined,
    viewMode: VALID_VIEWS.has(rawView) ? rawView : "columns",
    columns: sanitizeColumns(raw.columns),
    createdAt: asString(raw.createdAt, now),
    updatedAt: asString(raw.updatedAt, now),
  };
}

function sanitizeChecklist(rawChecklist: unknown): ChecklistItem[] {
  if (!Array.isArray(rawChecklist)) return [];
  return rawChecklist
    .filter(isRecord)
    .map((item) => ({
      id: asString(item.id, createId("chk")),
      text: asString(item.text).trim(),
      done: Boolean(item.done),
    }))
    .filter((item) => item.text.length > 0);
}

export function sanitizeNote(
  raw: unknown,
  boards: BoardItem[],
  idx: number
): NoteItem | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const fallbackBoard = boards[0];
  const board =
    boards.find((b) => b.id === raw.boardId) ?? fallbackBoard;
  if (!board) return null;

  const column =
    board.columns.find((c) => c.id === raw.columnId) ?? board.columns[0];
  const rawColor = asString(raw.color, "yellow") as StickyColor;
  const rawPin = asString(raw.pinStyle, "pin") as PinStyle;
  const rawStatus = asString(raw.status, "active") as NoteStatus;

  const tags = Array.isArray(raw.tags)
    ? Array.from(
        new Set(
          raw.tags
            .filter((t): t is string => typeof t === "string")
            .map(normalizeTag)
            .filter(Boolean)
        )
      )
    : [];

  return {
    id: asString(raw.id, createId("note")),
    boardId: board.id,
    columnId: column.id,
    title: asString(raw.title, "Untitled Note").trim() || "Untitled Note",
    emoji: asString(raw.emoji).trim() || undefined,
    body: asString(raw.body).trim() || undefined,
    color: VALID_COLORS.has(rawColor) ? rawColor : "yellow",
    pinStyle: VALID_PINS.has(rawPin) ? rawPin : "pin",
    checklist: sanitizeChecklist(raw.checklist),
    tags,
    dueLabel: asString(raw.dueLabel).trim() || undefined,
    dueDateISO: asString(raw.dueDateISO).trim() || undefined,
    assignee: asString(raw.assignee).trim() || undefined,
    starred: Boolean(raw.starred),
    order: typeof raw.order === "number" ? raw.order : idx,
    status: VALID_STATUSES.has(rawStatus) ? rawStatus : "active",
    createdAt: asString(raw.createdAt, now),
    updatedAt: asString(raw.updatedAt, now),
    deletedAt: asString(raw.deletedAt).trim() || undefined,
  };
}

/**
 * Validates and migrates raw persisted or imported JSON into DormBoardStateV1.
 * Supports legacy v0 (unversioned `{ boards, notes }` or flat `{ notes }`) payloads.
 */
export function migrateToLatestState(raw: unknown): DormBoardStateV1 {
  if (!isRecord(raw)) {
    throw new Error("Invalid backup format: expected a JSON object.");
  }

  // Handle v0 unversioned or flat notes array
  const rawVersion = typeof raw.version === "number" ? raw.version : 0;
  if (rawVersion > 1) {
    throw new Error(
      `Unsupported backup version v${rawVersion}. Please update DormBoard.`
    );
  }

  let boards: BoardItem[] = [];
  if (Array.isArray(raw.boards) && raw.boards.length > 0) {
    boards = raw.boards
      .map((b, i) => sanitizeBoard(b, i))
      .filter((b): b is BoardItem => b !== null);
  }

  if (boards.length === 0) {
    const empty = createInitialEmptyState();
    boards = [empty.boards[0]];
  }

  const rawNotes = Array.isArray(raw.notes) ? raw.notes : [];
  const notes = rawNotes
    .map((n, i) => sanitizeNote(n, boards, i))
    .filter((n): n is NoteItem => n !== null);

  const rawActiveId = asString(raw.activeBoardId);
  const activeBoardId = boards.some((b) => b.id === rawActiveId)
    ? rawActiveId
    : boards[0].id;

  const rawZoom = typeof raw.zoom === "number" ? raw.zoom : 1;
  const zoom = Math.min(1.25, Math.max(0.75, rawZoom));

  return {
    version: 1,
    activeBoardId,
    zoom,
    boards,
    notes,
    lastModified: asString(raw.lastModified, new Date().toISOString()),
  };
}

export function mergeImportedState(
  current: DormBoardStateV1,
  incoming: DormBoardStateV1
): DormBoardStateV1 {
  const boardMap = new Map<string, BoardItem>();
  for (const b of current.boards) boardMap.set(b.id, b);
  for (const b of incoming.boards) {
    if (!boardMap.has(b.id)) {
      boardMap.set(b.id, b);
    } else {
      const existing = boardMap.get(b.id)!;
      const existingColIds = new Set(existing.columns.map((c) => c.id));
      const mergedColumns = [
        ...existing.columns,
        ...b.columns.filter((c) => !existingColIds.has(c.id)),
      ].map((c, idx) => ({ ...c, order: idx }));
      boardMap.set(b.id, {
        ...existing,
        columns: mergedColumns,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  const noteMap = new Map<string, NoteItem>();
  for (const n of current.notes) noteMap.set(n.id, n);
  for (const n of incoming.notes) {
    if (!noteMap.has(n.id)) {
      noteMap.set(n.id, n);
    } else {
      // Keep the newer copy if both share an ID
      const existing = noteMap.get(n.id)!;
      if (n.updatedAt > existing.updatedAt) {
        noteMap.set(n.id, n);
      }
    }
  }

  return {
    ...current,
    boards: Array.from(boardMap.values()),
    notes: Array.from(noteMap.values()),
    lastModified: new Date().toISOString(),
  };
}
