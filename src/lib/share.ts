import LZString from "lz-string";
import { migrateToLatestState } from "@/lib/migrations";
import type { BoardItem, NoteItem, SharedSnapshotPayload } from "@/types/dormboard";

export const SHARE_HASH_PREFIX = "#board=";
export const SAFE_URL_LENGTH_WARN = 2000;
export const SAFE_URL_LENGTH_DANGER = 6000;

export function encodeBoardSnapshot(
  board: BoardItem,
  notes: NoteItem[]
): {
  hash: string;
  compressedLength: number;
  lengthStatus: "ok" | "warn" | "danger";
} {
  const activeNotes = notes.filter(
    (n) => n.boardId === board.id && n.status === "active"
  );
  const payload: SharedSnapshotPayload = {
    v: 1,
    exportedAt: new Date().toISOString(),
    board,
    notes: activeNotes,
  };
  const json = JSON.stringify(payload);
  const compressed = LZString.compressToEncodedURIComponent(json);
  const hash = `${SHARE_HASH_PREFIX}${compressed}`;
  const compressedLength = hash.length;
  const lengthStatus =
    compressedLength >= SAFE_URL_LENGTH_DANGER
      ? "danger"
      : compressedLength >= SAFE_URL_LENGTH_WARN
      ? "warn"
      : "ok";
  return { hash, compressedLength, lengthStatus };
}

export function decodeBoardSnapshot(hash: string): SharedSnapshotPayload | null {
  if (!hash || !hash.startsWith(SHARE_HASH_PREFIX)) return null;
  const token = hash.slice(SHARE_HASH_PREFIX.length).trim();
  if (!token) return null;

  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(token);
    if (!decompressed) return null;
    const raw = JSON.parse(decompressed) as Record<string, unknown>;
    if (!raw || typeof raw !== "object" || !raw.board) return null;

    const normalized = migrateToLatestState({
      version: 1,
      boards: [raw.board],
      notes: Array.isArray(raw.notes) ? raw.notes : [],
    });

    return {
      v: 1,
      exportedAt:
        typeof raw.exportedAt === "string"
          ? raw.exportedAt
          : new Date().toISOString(),
      board: normalized.boards[0],
      notes: normalized.notes,
    };
  } catch {
    return null;
  }
}
