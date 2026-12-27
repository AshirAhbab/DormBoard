export type StickyColor =
  | "yellow"
  | "mint"
  | "coral"
  | "lavender"
  | "sky"
  | "peach"
  | "rose"
  | "lemon"
  | "teal"
  | "periwinkle"
  | "sand"
  | "cream";

export type PinStyle = "pin" | "tape" | "clip";

export type BoardViewMode = "columns" | "grid";

export type NoteStatus = "active" | "archived" | "trashed";

export type BoardTheme = "cork" | "dark" | "cream" | "sage";

export type NoteSortBy = "manual" | "due" | "progress" | "color" | "updated";

export type DueFilterMode = "all" | "today" | "overdue";

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  indent?: 0 | 1;
}

export interface CompletionBadge {
  emoji: string;
  label: string;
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
  locked?: boolean;
  completionBadge?: CompletionBadge;
  order: number;
  status: NoteStatus;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface NoteTemplate {
  id: string;
  name: string;
  emoji?: string;
  body?: string;
  color: StickyColor;
  pinStyle: PinStyle;
  checklist: { text: string; indent?: 0 | 1 }[];
  tags: string[];
  completionBadge?: CompletionBadge;
}

export interface AchievementsState {
  unlockedIds: string[];
  totalTasksCompleted: number;
  lastUpdatedAt: string;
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
  theme?: BoardTheme;
  sortBy?: NoteSortBy;
  boards: BoardItem[];
  notes: NoteItem[];
  templates?: NoteTemplate[];
  achievements?: AchievementsState;
  lastModified: string;
}

export interface FilterState {
  search: string;
  starredOnly: boolean;
  dueFilter?: DueFilterMode;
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
