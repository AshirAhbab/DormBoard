export type StickyColor =
  | "yellow"
  | "mint"
  | "coral"
  | "lavender"
  | "sky"
  | "peach";

export type PinStyle = "pin" | "tape" | "clip";

export type BoardViewMode = "columns" | "grid";

export type NoteStatus = "active" | "archived" | "trashed";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  indent?: 0 | 1;
}

export interface NoteItem {
  id: string;
  boardId: string;
  columnId: string;
  title: string;
  emoji?: string;
  body?: string;
  color: StickyColor;
  pinStyle: PinStyle;
  checklist: ChecklistItem[];
  tags: string[];
  dueLabel?: string;
  dueDateISO?: string;
  assignee?: string;
  starred: boolean;
  order: number;
  status: NoteStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface ColumnItem {
  id: string;
  title: string;
  order: number;
}

export interface BoardItem {
  id: string;
  name: string;
  icon: string;
  subtitle?: string;
  viewMode: BoardViewMode;
  columns: ColumnItem[];
  createdAt: string;
  updatedAt: string;
}

export interface DormBoardStateV1 {
  version: 1;
  activeBoardId: string;
  zoom: number;
  boards: BoardItem[];
  notes: NoteItem[];
  lastModified: string;
}

export interface FilterState {
  search: string;
  starredOnly: boolean;
  colors: StickyColor[];
  tags: string[];
}

export interface StorageStats {
  bytes: number;
  formatted: string;
  percentOfQuota: number;
  nearQuota: boolean;
  quotaExceeded: boolean;
}

export interface SharedSnapshotPayload {
  v: 1;
  exportedAt: string;
  board: BoardItem;
  notes: NoteItem[];
}
