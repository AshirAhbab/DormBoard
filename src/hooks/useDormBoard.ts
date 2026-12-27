"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createEmptyAchievements,
  evaluateAchievements,
} from "@/lib/achievements";
import {
  clearCloudSyncConfig,
  getContentSyncSignature,
  loadCloudSyncConfig,
  pullStateFromCloud,
  pushStateToCloud,
  saveCloudSyncConfig,
  shouldApplyPulledState,
  testCloudConnection,
  type CloudConnectionStatus,
  type CloudSyncConfig,
} from "@/lib/cloudSync";
import { mergeImportedState, migrateToLatestState } from "@/lib/migrations";
import { createInitialEmptyState } from "@/lib/seed";
import { decodeBoardSnapshot, SHARE_HASH_PREFIX } from "@/lib/share";
import {
  calculateStorageStats,
  loadDormBoardState,
  saveDormBoardState,
  STORAGE_KEY,
} from "@/lib/storage";
import {
  createId,
  getLocalTodayISO,
  getNoteProgress,
  isDueToday,
  isOverdue,
} from "@/lib/utils";
import type {
  BoardItem,
  BoardTheme,
  BoardViewMode,
  ChecklistItem,
  CompletionBadge,
  DormBoardStateV1,
  FilterState,
  NoteItem,
  NoteSortBy,
  NoteTemplate,
  PinStyle,
  SharedSnapshotPayload,
  StickyColor,
  StorageStats,
} from "@/types/dormboard";

export interface ToastMessage {
  id: string;
  message: string;
  type: "info" | "success" | "warning" | "error";
  canUndo?: boolean;
}

export interface NoteDraftInput {
  boardId?: string;
  columnId?: string;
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
  starred?: boolean;
  locked?: boolean;
  completionBadge?: CompletionBadge;
}

const MAX_UNDO_STACK = 25;
const AUTO_PULL_THROTTLE_MS = 15_000;

export function useDormBoard() {
  const [state, setState] = useState<DormBoardStateV1>(() =>
    createInitialEmptyState()
  );
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageStats, setStorageStats] = useState<StorageStats>(() =>
    calculateStorageStats(JSON.stringify(createInitialEmptyState()))
  );
  const [storageError, setStorageError] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<DormBoardStateV1[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [sharedSnapshot, setSharedSnapshot] =
    useState<SharedSnapshotPayload | null>(null);
  const [quotaBannerDismissed, setQuotaBannerDismissed] = useState(false);
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const cloudConfigRef = useRef<CloudSyncConfig | null>(null);
  cloudConfigRef.current = cloudConfig;
  const lastSyncedSignatureRef = useRef<string | null>(null);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoPullAtRef = useRef<number>(0);

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    starredOnly: false,
    dueFilter: "all",
    colors: [],
    tags: [],
  });
  const [recentlyCompletedNoteId, setRecentlyCompletedNoteId] = useState<
    string | null
  >(null);

  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (
      message: string,
      type: ToastMessage["type"] = "info",
      canUndo = false
    ) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: createId("toast"), message, type, canUndo });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  // Hydration-safe initial read + URL hash snapshot detection
  useEffect(() => {
    const loaded = loadDormBoardState();
    setState(loaded.state);
    setStorageStats(loaded.stats);
    if (loaded.recoveredFromError) {
      setStorageError(loaded.recoveredFromError);
    }

    const inspectHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith(SHARE_HASH_PREFIX)) {
        const decoded = decodeBoardSnapshot(hash);
        if (decoded) {
          setSharedSnapshot(decoded);
        } else {
          showToast(
            "Shared board link is invalid or truncated.",
            "error"
          );
        }
      } else {
        setSharedSnapshot(null);
      }
    };

    inspectHash();
    lastSyncedSignatureRef.current = getContentSyncSignature(loaded.state);
    const initialCloudConfig = loadCloudSyncConfig();
    setCloudConfig(initialCloudConfig);
    setIsHydrated(true);

    const runSilentAutoPull = async (cfg: CloudSyncConfig) => {
      if (
        cfg.autoPullOnOpen === false ||
        window.location.hash.startsWith(SHARE_HASH_PREFIX) ||
        autoSyncTimerRef.current !== null
      ) {
        return;
      }
      lastAutoPullAtRef.current = Date.now();
      try {
        const remote = await pullStateFromCloud(cfg);
        const currentLocal = latestStateRef.current;
        if (shouldApplyPulledState(currentLocal, remote)) {
          lastSyncedSignatureRef.current = getContentSyncSignature(remote);
          setState(remote);
          const res = saveDormBoardState(remote);
          setStorageStats(res.stats);
          setStorageError(res.ok ? null : res.error ?? null);
          const updated: CloudSyncConfig = {
            ...cfg,
            lastSyncedAt: new Date().toISOString(),
          };
          saveCloudSyncConfig(updated);
          setCloudConfig(updated);
          showToast("Synced latest notes from your cloud storage.", "info");
        }
      } catch {
        // Ignore silent auto-pull errors (e.g., offline or empty remote key)
      }
    };

    if (initialCloudConfig && initialCloudConfig.autoPullOnOpen !== false) {
      void runSilentAutoPull(initialCloudConfig);
    }

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      const activeCfg = cloudConfigRef.current;
      if (!activeCfg || activeCfg.autoPullOnOpen === false) return;
      if (Date.now() - lastAutoPullAtRef.current < AUTO_PULL_THROTTLE_MS) {
        return;
      }
      void runSilentAutoPull(activeCfg);
    };

    const onHashChange = () => inspectHash();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || (event.key === STORAGE_KEY && event.newValue === null)) {
        const empty = createInitialEmptyState();
        lastSyncedSignatureRef.current = getContentSyncSignature(empty);
        setState(empty);
        setStorageStats(calculateStorageStats(JSON.stringify(empty)));
        return;
      }
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = migrateToLatestState(JSON.parse(event.newValue));
        lastSyncedSignatureRef.current = getContentSyncSignature(parsed);
        setState(parsed);
        setStorageStats(calculateStorageStats(event.newValue));
      } catch {
        // Ignore invalid cross-tab writes
      }
    };

    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [showToast]);

  const isReadOnlySnapshot = sharedSnapshot !== null;

  // Debounced localStorage persistence after hydration
  useEffect(() => {
    if (!isHydrated) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const res = saveDormBoardState(state);
      setStorageStats(res.stats);
      setStorageError(res.ok ? null : res.error ?? null);
    }, 220);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [state, isHydrated]);

  // Debounced BYOS auto-sync ONLY when boards or notes actually change (never triggered by lastSyncedAt updates)
  useEffect(() => {
    if (!isHydrated || isReadOnlySnapshot) return;
    const cfg = cloudConfigRef.current;
    if (!cfg?.autoSync) return;

    const currentSignature = getContentSyncSignature(state);
    if (currentSignature === lastSyncedSignatureRef.current) return;

    if (autoSyncTimerRef.current) clearTimeout(autoSyncTimerRef.current);
    autoSyncTimerRef.current = setTimeout(() => {
      autoSyncTimerRef.current = null;
      const activeCfg = cloudConfigRef.current;
      const latest = latestStateRef.current;
      const latestSignature = getContentSyncSignature(latest);
      if (
        !activeCfg?.autoSync ||
        latestSignature === lastSyncedSignatureRef.current
      ) {
        return;
      }

      pushStateToCloud(activeCfg, latest)
        .then(() => {
          lastSyncedSignatureRef.current = latestSignature;
          const updated: CloudSyncConfig = {
            ...activeCfg,
            lastSyncedAt: new Date().toISOString(),
          };
          saveCloudSyncConfig(updated);
          setCloudConfig((prev) =>
            prev
              ? { ...prev, lastSyncedAt: updated.lastSyncedAt }
              : updated
          );
          setCloudError(null);
        })
        .catch((err) => {
          setCloudError(
            err instanceof Error ? err.message : "Auto-sync failed."
          );
        });
    }, 1200);

    return () => {
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
    };
  }, [state, isHydrated, isReadOnlySnapshot]);

  // Flush pending debounced local & cloud saves on page hide/unload
  useEffect(() => {
    if (!isHydrated) return;
    const flush = () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        saveDormBoardState(latestStateRef.current);
      }
      const activeCfg = cloudConfigRef.current;
      const latest = latestStateRef.current;
      const latestSignature = getContentSyncSignature(latest);
      if (
        autoSyncTimerRef.current &&
        activeCfg?.autoSync &&
        !isReadOnlySnapshot &&
        latestSignature !== lastSyncedSignatureRef.current
      ) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
        lastSyncedSignatureRef.current = latestSignature;
        void pushStateToCloud(activeCfg, latest, {
          keepalive: true,
        }).catch(() => {});
      }
    };
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
    };
  }, [isHydrated, isReadOnlySnapshot]);

  const commitState = useCallback(
    (
      updater: (prev: DormBoardStateV1) => DormBoardStateV1,
      recordUndo = true
    ) => {
      setState((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (recordUndo) {
          setUndoStack((stack) => [...stack.slice(-(MAX_UNDO_STACK - 1)), prev]);
        }
        return {
          ...next,
          lastModified: new Date().toISOString(),
        };
      });
    },
    []
  );

  const undo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setState({
        ...previous,
        lastModified: new Date().toISOString(),
      });
      showToast("Action undone.", "info");
      return stack.slice(0, -1);
    });
  }, [showToast]);

  // Evaluate & unlock achievements cleanly when state milestones are met
  useEffect(() => {
    if (!isHydrated || isReadOnlySnapshot) return;
    const { nextAchievements, newlyUnlocked } = evaluateAchievements(
      state,
      state.achievements,
      { cloudConnected: Boolean(cloudConfig) }
    );
    if (newlyUnlocked.length > 0) {
      setState((prev) => ({
        ...prev,
        achievements: nextAchievements,
        lastModified: new Date().toISOString(),
      }));
      const first = newlyUnlocked[0];
      showToast(
        `${first.emoji} Achievement Unlocked: ${first.title}!`,
        "success"
      );
    }
  }, [
    state,
    isHydrated,
    isReadOnlySnapshot,
    cloudConfig,
    showToast,
  ]);

  // Active board (switches cleanly to shared read-only snapshot if viewing #board=...)

  const activeBoard: BoardItem = useMemo(() => {
    if (sharedSnapshot) return sharedSnapshot.board;
    return (
      state.boards.find((b) => b.id === state.activeBoardId) ?? state.boards[0]
    );
  }, [sharedSnapshot, state.boards, state.activeBoardId]);

  const boardNotes: NoteItem[] = useMemo(() => {
    if (sharedSnapshot) return sharedSnapshot.notes;
    return state.notes.filter(
      (n) => n.boardId === activeBoard.id && n.status === "active"
    );
  }, [sharedSnapshot, state.notes, activeBoard.id]);

  // All tags across active board
  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of boardNotes) {
      for (const tag of note.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [boardNotes]);

  const filteredNotes = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const todayISO = getLocalTodayISO();
    const sortBy = state.sortBy ?? "manual";
    const colorOrder: Record<StickyColor, number> = {
      yellow: 0,
      mint: 1,
      coral: 2,
      lavender: 3,
      sky: 4,
      peach: 5,
      rose: 6,
      lemon: 7,
      teal: 8,
      periwinkle: 9,
      sand: 10,
      cream: 11,
    };

    return boardNotes
      .filter((note) => {
        if (filters.starredOnly && !note.starred) return false;
        if (filters.dueFilter === "today" && !isDueToday(note.dueDateISO, todayISO)) {
          return false;
        }
        if (
          filters.dueFilter === "overdue" &&
          !isOverdue(note.dueDateISO, todayISO)
        ) {
          return false;
        }
        if (
          filters.colors.length > 0 &&
          !filters.colors.includes(note.color)
        ) {
          return false;
        }
        if (
          filters.tags.length > 0 &&
          !filters.tags.some((t) => note.tags.includes(t))
        ) {
          return false;
        }
        if (q) {
          const haystack = [
            note.title,
            note.body ?? "",
            note.assignee ?? "",
            note.dueLabel ?? "",
            ...note.tags,
            ...note.checklist.map((c) => c.text),
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.starred !== b.starred) return a.starred ? -1 : 1;
        if (sortBy === "due") {
          const da = a.dueDateISO ?? "9999-12-31";
          const db = b.dueDateISO ?? "9999-12-31";
          if (da !== db) return da.localeCompare(db);
        } else if (sortBy === "progress") {
          const pa = getNoteProgress(a).percent;
          const pb = getNoteProgress(b).percent;
          if (pa !== pb) return pb - pa;
        } else if (sortBy === "color") {
          if (a.color !== b.color) {
            return colorOrder[a.color] - colorOrder[b.color];
          }
        } else if (sortBy === "updated") {
          if (a.updatedAt !== b.updatedAt) {
            return b.updatedAt.localeCompare(a.updatedAt);
          }
        }
        return a.order - b.order;
      });
  }, [boardNotes, filters, state.sortBy]);

  const boardCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of state.notes) {
      if (n.status === "active") {
        map.set(n.boardId, (map.get(n.boardId) ?? 0) + 1);
      }
    }
    return map;
  }, [state.notes]);

  const archivedNotes = useMemo(
    () => state.notes.filter((n) => n.status === "archived"),
    [state.notes]
  );

  const trashedNotes = useMemo(
    () => state.notes.filter((n) => n.status === "trashed"),
    [state.notes]
  );

  // Board actions
  const setActiveBoard = useCallback(
    (boardId: string) => {
      if (sharedSnapshot) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
        setSharedSnapshot(null);
      }
      commitState((prev) => ({ ...prev, activeBoardId: boardId }), false);
      setFilters({
        search: "",
        starredOnly: false,
        dueFilter: "all",
        colors: [],
        tags: [],
      });
    },
    [commitState, sharedSnapshot]
  );

  const createBoard = useCallback(
    (input: {
      name: string;
      icon: string;
      subtitle?: string;
      viewMode?: BoardViewMode;
      columnTitles?: string[];
    }) => {
      const now = new Date().toISOString();
      const cols = (input.columnTitles?.length
        ? input.columnTitles
        : ["To Do", "In Progress", "Review"]
      ).map((title, idx) => ({
        id: createId("col"),
        title: title.trim() || `Column ${idx + 1}`,
        order: idx,
      }));
      const newBoard: BoardItem = {
        id: createId("board"),
        name: input.name.trim() || "New Board",
        icon: input.icon || "📌",
        subtitle: input.subtitle?.trim() || "Local Board",
        viewMode: input.viewMode ?? "grid",
        columns: cols,
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({
        ...prev,
        activeBoardId: newBoard.id,
        boards: [...prev.boards, newBoard],
      }));
      showToast(`Created board "${newBoard.name}"`, "success");
      return newBoard;
    },
    [commitState, showToast]
  );

  const updateBoard = useCallback(
    (
      boardId: string,
      patch: Partial<Pick<BoardItem, "name" | "icon" | "subtitle" | "viewMode" | "columns">>
    ) => {
      const now = new Date().toISOString();
      commitState((prev) => {
        const nextBoards = prev.boards.map((b) =>
          b.id === boardId ? { ...b, ...patch, updatedAt: now } : b
        );
        // Ensure notes referencing deleted columns safely fall back to first column
        const target = nextBoards.find((b) => b.id === boardId);
        const fallbackColId = target?.columns[0]?.id;
        const validColIds = new Set(target?.columns.map((c) => c.id) ?? []);
        const nextNotes = fallbackColId
          ? prev.notes.map((n) =>
              n.boardId === boardId && !validColIds.has(n.columnId)
                ? { ...n, columnId: fallbackColId, updatedAt: now }
                : n
            )
          : prev.notes;
        return { ...prev, boards: nextBoards, notes: nextNotes };
      });
    },
    [commitState]
  );

  const deleteBoard = useCallback(
    (boardId: string) => {
      if (state.boards.length <= 1) {
        showToast("You must keep at least one board.", "warning");
        return;
      }
      const target = state.boards.find((b) => b.id === boardId);
      commitState((prev) => {
        const remaining = prev.boards.filter((b) => b.id !== boardId);
        return {
          ...prev,
          boards: remaining,
          activeBoardId:
            prev.activeBoardId === boardId
              ? remaining[0].id
              : prev.activeBoardId,
          notes: prev.notes.filter((n) => n.boardId !== boardId),
        };
      });
      showToast(
        `Deleted board "${target?.name ?? "Board"}"`,
        "info",
        true
      );
    },
    [commitState, showToast, state.boards]
  );

  const setZoom = useCallback(
    (zoom: number) => {
      const clamped = Math.min(1.25, Math.max(0.75, Number(zoom.toFixed(2))));
      commitState((prev) => ({ ...prev, zoom: clamped }), false);
    },
    [commitState]
  );

  const setTheme = useCallback(
    (theme: BoardTheme) => {
      commitState((prev) => ({ ...prev, theme }), false);
    },
    [commitState]
  );

  const setSortBy = useCallback(
    (sortBy: NoteSortBy) => {
      commitState((prev) => ({ ...prev, sortBy }), false);
    },
    [commitState]
  );

  // Note CRUD
  const createNote = useCallback(
    (draft: NoteDraftInput) => {
      if (isReadOnlySnapshot) return null;
      const now = new Date().toISOString();
      const targetBoardId = draft.boardId ?? activeBoard.id;
      const targetBoard =
        state.boards.find((b) => b.id === targetBoardId) ?? activeBoard;
      const targetColId =
        draft.columnId &&
        targetBoard.columns.some((c) => c.id === draft.columnId)
          ? draft.columnId
          : targetBoard.columns[0].id;

      const existingInCol = state.notes.filter(
        (n) =>
          n.boardId === targetBoard.id &&
          n.columnId === targetColId &&
          n.status === "active"
      );

      const newNote: NoteItem = {
        id: createId("note"),
        boardId: targetBoard.id,
        columnId: targetColId,
        title: draft.title.trim() || "Untitled Note",
        emoji: draft.emoji?.trim() || undefined,
        body: draft.body?.trim() || undefined,
        color: draft.color,
        pinStyle: draft.pinStyle,
        checklist: draft.checklist,
        tags: draft.tags,
        dueLabel: draft.dueLabel?.trim() || undefined,
        dueDateISO: draft.dueDateISO?.trim() || undefined,
        assignee: draft.assignee?.trim() || undefined,
        starred: Boolean(draft.starred),
        locked: Boolean(draft.locked),
        completionBadge: draft.completionBadge,
        order: existingInCol.length,
        status: "active",
        createdAt: now,
        updatedAt: now,
      };

      commitState((prev) => ({
        ...prev,
        notes: [...prev.notes, newNote],
      }));
      showToast("Sticky note pinned to board.", "success");
      return newNote;
    },
    [activeBoard, commitState, isReadOnlySnapshot, showToast, state.boards, state.notes]
  );

  const updateNote = useCallback(
    (
      noteId: string,
      patch: Partial<Omit<NoteItem, "id" | "createdAt">>
    ) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (target?.locked && patch.locked !== false) {
        showToast("Note is locked. Unlock it first to edit.", "warning");
        return;
      }
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? { ...n, ...patch, updatedAt: now } : n
        ),
      }));
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const toggleChecklistItem = useCallback(
    (noteId: string, itemId: string) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (!target || target.locked) {
        if (target?.locked) {
          showToast("Note is locked. Unlock it first to check items.", "warning");
        }
        return;
      }
      const item = target.checklist.find((c) => c.id === itemId);
      const markingDone = Boolean(item && !item.done);
      const willCompleteNote =
        markingDone &&
        target.checklist.length > 0 &&
        target.checklist.every((c) => (c.id === itemId ? true : c.done));

      if (willCompleteNote) {
        setRecentlyCompletedNoteId(noteId);
        setTimeout(() => {
          setRecentlyCompletedNoteId((cur) => (cur === noteId ? null : cur));
        }, 1600);
      }

      const now = new Date().toISOString();
      commitState((prev) => {
        const prevAch = prev.achievements ?? createEmptyAchievements();
        return {
          ...prev,
          achievements: markingDone
            ? {
                ...prevAch,
                totalTasksCompleted: prevAch.totalTasksCompleted + 1,
                lastUpdatedAt: now,
              }
            : prevAch,
          notes: prev.notes.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  updatedAt: now,
                  checklist: n.checklist.map((c) =>
                    c.id === itemId ? { ...c, done: !c.done } : c
                  ),
                }
              : n
          ),
        };
      });
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const setChecklistItemIndent = useCallback(
    (noteId: string, itemId: string, indent: 0 | 1) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (target?.locked) return;
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => {
          if (n.id !== noteId) return n;
          const idx = n.checklist.findIndex((c) => c.id === itemId);
          if (idx <= 0 && indent === 1) return n;
          const nextChecklist = n.checklist.map((c, i) =>
            c.id === itemId ? { ...c, indent: i === 0 ? 0 : indent } : c
          );
          return { ...n, updatedAt: now, checklist: nextChecklist };
        }),
      }));
    },
    [commitState, isReadOnlySnapshot]
  );

  const resetNoteChecklist = useCallback(
    (noteId: string) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (target?.locked) {
        showToast("Unlock note first to reset its checklist.", "warning");
        return;
      }
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? {
                ...n,
                updatedAt: now,
                checklist: n.checklist.map((c) => ({ ...c, done: false })),
              }
            : n
        ),
      }));
      showToast("Checklist reset.", "info", true);
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const toggleLockNote = useCallback(
    (noteId: string) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      const nextLocked = !target?.locked;
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? { ...n, locked: nextLocked, updatedAt: now } : n
        ),
      }));
      showToast(nextLocked ? "Note locked." : "Note unlocked.", "info");
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const duplicateNote = useCallback(
    (noteId: string) => {
      if (isReadOnlySnapshot) return;
      const source = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (!source) return;
      const now = new Date().toISOString();
      const cloned: NoteItem = {
        ...source,
        id: createId("note"),
        title: `${source.title} (Copy)`,
        locked: false,
        checklist: source.checklist.map((c) => ({ ...c, id: createId("chk") })),
        order: source.order + 1,
        createdAt: now,
        updatedAt: now,
      };
      commitState((prev) => ({
        ...prev,
        notes: [...prev.notes, cloned],
      }));
      showToast("Note duplicated.", "success");
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const importAiNotes = useCallback(
    (incomingNotes: NoteItem[]) => {
      if (isReadOnlySnapshot || incomingNotes.length === 0) return;
      commitState((prev) => {
        const maxOrder = prev.notes.reduce(
          (max, n) =>
            n.boardId === activeBoard.id ? Math.max(max, n.order) : max,
          -1
        );
        const ordered = incomingNotes.map((n, idx) => ({
          ...n,
          order: maxOrder + 1 + idx,
        }));
        return {
          ...prev,
          notes: [...prev.notes, ...ordered],
        };
      });
      showToast(
        `Pinned ${incomingNotes.length} AI-generated note(s).`,
        "success",
        true
      );
    },
    [activeBoard.id, commitState, isReadOnlySnapshot, showToast]
  );

  const saveNoteAsTemplate = useCallback(
    (noteId: string) => {
      const source = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (!source) return;
      const tpl: NoteTemplate = {
        id: createId("tpl"),
        name: source.title,
        emoji: source.emoji,
        body: source.body,
        color: source.color,
        pinStyle: source.pinStyle,
        tags: [...source.tags],
        completionBadge: source.completionBadge,
        checklist: source.checklist.map((c) => ({
          text: c.text,
          indent: c.indent,
        })),
      };
      commitState((prev) => ({
        ...prev,
        templates: [...(prev.templates ?? []), tpl],
      }));
      showToast(`Saved "${tpl.name}" as a reusable template.`, "success");
    },
    [commitState, showToast]
  );

  const deleteTemplate = useCallback(
    (templateId: string) => {
      commitState((prev) => ({
        ...prev,
        templates: (prev.templates ?? []).filter((t) => t.id !== templateId),
      }));
      showToast("Template removed.", "info");
    },
    [commitState, showToast]
  );

  const toggleStar = useCallback(
    (noteId: string) => {
      if (isReadOnlySnapshot) return;
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? { ...n, starred: !n.starred, updatedAt: now } : n
        ),
      }));
    },
    [commitState, isReadOnlySnapshot]
  );

  const archiveNote = useCallback(
    (noteId: string) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (target?.locked) {
        showToast("Note is locked. Unlock it first to archive.", "warning");
        return;
      }
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId ? { ...n, status: "archived", updatedAt: now } : n
        ),
      }));
      showToast("Note archived.", "info", true);
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const trashNote = useCallback(
    (noteId: string) => {
      if (isReadOnlySnapshot) return;
      const target = latestStateRef.current.notes.find((n) => n.id === noteId);
      if (target?.locked) {
        showToast("Note is locked. Unlock it first to delete.", "warning");
        return;
      }
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? { ...n, status: "trashed", deletedAt: now, updatedAt: now }
            : n
        ),
      }));
      showToast("Note moved to Trash.", "info", true);
    },
    [commitState, isReadOnlySnapshot, showToast]
  );

  const restoreNote = useCallback(
    (noteId: string) => {
      const now = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? { ...n, status: "active", deletedAt: undefined, updatedAt: now }
            : n
        ),
      }));
      showToast("Note restored to board.", "success");
    },
    [commitState, showToast]
  );

  const permanentlyDeleteNote = useCallback(
    (noteId: string) => {
      commitState((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== noteId),
      }));
    },
    [commitState]
  );

  const emptyTrash = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.status !== "trashed"),
    }));
    showToast("Trash emptied.", "info");
  }, [commitState, showToast]);

  const moveNote = useCallback(
    (noteId: string, targetColumnId: string, overNoteId?: string) => {
      if (isReadOnlySnapshot) return;
      const now = new Date().toISOString();
      commitState((prev) => {
        const moving = prev.notes.find((n) => n.id === noteId);
        if (!moving) return prev;

        const siblings = prev.notes
          .filter(
            (n) =>
              n.boardId === moving.boardId &&
              n.columnId === targetColumnId &&
              n.status === "active" &&
              n.id !== noteId
          )
          .sort((a, b) => a.order - b.order);

        let insertIdx = siblings.length;
        if (overNoteId) {
          const foundIdx = siblings.findIndex((n) => n.id === overNoteId);
          if (foundIdx !== -1) insertIdx = foundIdx;
        }

        const updatedMoving: NoteItem = {
          ...moving,
          columnId: targetColumnId,
          updatedAt: now,
        };
        siblings.splice(insertIdx, 0, updatedMoving);

        const orderById = new Map<string, number>();
        siblings.forEach((n, idx) => orderById.set(n.id, idx));

        return {
          ...prev,
          notes: prev.notes.map((n) => {
            if (n.id === noteId) {
              return {
                ...updatedMoving,
                order: orderById.get(noteId) ?? insertIdx,
              };
            }
            if (orderById.has(n.id)) {
              return { ...n, order: orderById.get(n.id)! };
            }
            return n;
          }),
        };
      });
    },
    [commitState, isReadOnlySnapshot]
  );

  // Import / Export / Reset / Shared Snapshot
  const importBackup = useCallback(
    (rawText: string, mode: "merge" | "replace") => {
      const cleaned = rawText.replace(/^\uFEFF/, "").trim();
      const parsed = JSON.parse(cleaned) as unknown;
      const validated = migrateToLatestState(parsed);

      const nextState =
        mode === "replace"
          ? { ...validated, lastModified: new Date().toISOString() }
          : mergeImportedState(latestStateRef.current, validated);

      if (sharedSnapshot) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search
        );
        setSharedSnapshot(null);
      }

      setFilters({ search: "", starredOnly: false, colors: [], tags: [] });
      commitState(() => nextState);

      // Flush immediately to localStorage so reloading or closing never drops imported data
      const res = saveDormBoardState(nextState);
      setStorageStats(res.stats);
      setStorageError(res.ok ? null : res.error ?? null);

      showToast(
        mode === "replace"
          ? `Restored ${nextState.boards.length} board(s) and ${nextState.notes.length} note(s).`
          : `Merged backup (${validated.boards.length} board(s), ${validated.notes.length} note(s)).`,
        "success"
      );
    },
    [commitState, sharedSnapshot, showToast]
  );

  const resetDemoData = useCallback(() => {
    const empty = createInitialEmptyState();
    commitState(() => empty);
    setFilters({ search: "", starredOnly: false, colors: [], tags: [] });
    showToast("Cleared all notes and reset to a fresh board.", "info", true);
  }, [commitState, showToast]);

  const exitSharedSnapshot = useCallback(() => {
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search
    );
    setSharedSnapshot(null);
  }, []);

  const saveSharedSnapshotToLocal = useCallback(() => {
    if (!sharedSnapshot) return;
    const now = new Date().toISOString();
    const newBoardId = createId("board");
    const colIdMap = new Map<string, string>();
    const newColumns = sharedSnapshot.board.columns.map((c, idx) => {
      const newId = createId("col");
      colIdMap.set(c.id, newId);
      return { ...c, id: newId, order: idx };
    });

    const copiedBoard: BoardItem = {
      ...sharedSnapshot.board,
      id: newBoardId,
      name: `${sharedSnapshot.board.name} (Shared Copy)`,
      columns: newColumns,
      createdAt: now,
      updatedAt: now,
    };

    const copiedNotes: NoteItem[] = sharedSnapshot.notes.map((n, idx) => ({
      ...n,
      id: createId("note"),
      boardId: newBoardId,
      columnId: colIdMap.get(n.columnId) ?? newColumns[0].id,
      order: idx,
      createdAt: now,
      updatedAt: now,
    }));

    commitState((prev) => ({
      ...prev,
      activeBoardId: newBoardId,
      boards: [...prev.boards, copiedBoard],
      notes: [...prev.notes, ...copiedNotes],
    }));

    exitSharedSnapshot();
    showToast(`Saved "${copiedBoard.name}" locally.`, "success");
  }, [commitState, exitSharedSnapshot, sharedSnapshot, showToast]);

  const updateCloudConfig = useCallback((config: CloudSyncConfig) => {
    saveCloudSyncConfig(config);
    setCloudConfig(config);
    setCloudError(null);
  }, []);

  const disconnectCloudConfig = useCallback(() => {
    clearCloudSyncConfig();
    setCloudConfig(null);
    setCloudError(null);
    showToast("Disconnected cloud API key from this browser.", "info");
  }, [showToast]);

  const checkCloudConnection = useCallback(
    async (overrideConfig?: CloudSyncConfig): Promise<CloudConnectionStatus> => {
      const target = overrideConfig ?? cloudConfig;
      if (!target) {
        throw new Error("No cloud API configuration provided.");
      }
      setCloudSyncing(true);
      setCloudError(null);
      try {
        return await testCloudConnection(target);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Connection check failed.";
        setCloudError(msg);
        throw err;
      } finally {
        setCloudSyncing(false);
      }
    },
    [cloudConfig]
  );

  const syncToCloud = useCallback(
    async (overrideConfig?: CloudSyncConfig) => {
      const target = overrideConfig ?? cloudConfig;
      if (!target) return;
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
      setCloudSyncing(true);
      setCloudError(null);
      try {
        const snapshot = latestStateRef.current;
        await pushStateToCloud(target, snapshot);
        lastSyncedSignatureRef.current = getContentSyncSignature(snapshot);
        const updated: CloudSyncConfig = {
          ...target,
          lastSyncedAt: new Date().toISOString(),
        };
        saveCloudSyncConfig(updated);
        setCloudConfig(updated);
        showToast("Saved entire workspace to your cloud storage API.", "success");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to save to cloud API.";
        setCloudError(msg);
        showToast(msg, "error");
        throw err;
      } finally {
        setCloudSyncing(false);
      }
    },
    [cloudConfig, showToast]
  );

  const restoreFromCloud = useCallback(
    async (overrideConfig?: CloudSyncConfig, mode: "replace" | "merge" = "replace") => {
      const target = overrideConfig ?? cloudConfig;
      if (!target) return;
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
        autoSyncTimerRef.current = null;
      }
      setCloudSyncing(true);
      setCloudError(null);
      try {
        const remoteState = await pullStateFromCloud(target);
        const nextState =
          mode === "replace"
            ? { ...remoteState, lastModified: new Date().toISOString() }
            : mergeImportedState(latestStateRef.current, remoteState);

        if (sharedSnapshot) {
          window.history.replaceState(
            null,
            "",
            window.location.pathname + window.location.search
          );
          setSharedSnapshot(null);
        }

        lastSyncedSignatureRef.current = getContentSyncSignature(nextState);
        setFilters({ search: "", starredOnly: false, colors: [], tags: [] });
        commitState(() => nextState);

        const res = saveDormBoardState(nextState);
        setStorageStats(res.stats);
        setStorageError(res.ok ? null : res.error ?? null);

        const updated: CloudSyncConfig = {
          ...target,
          lastSyncedAt: new Date().toISOString(),
        };
        saveCloudSyncConfig(updated);
        setCloudConfig(updated);

        showToast(
          `Restored ${nextState.boards.length} board(s) and ${nextState.notes.length} note(s) from your storage.`,
          "success"
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to restore from cloud API.";
        setCloudError(msg);
        showToast(msg, "error");
        throw err;
      } finally {
        setCloudSyncing(false);
      }
    },
    [cloudConfig, commitState, sharedSnapshot, showToast]
  );

  return {
    state,
    isHydrated,
    storageStats,
    storageError,
    quotaBannerDismissed,
    dismissQuotaBanner: () => setQuotaBannerDismissed(true),
    undoCount: undoStack.length,
    undo,
    toast,
    dismissToast,
    sharedSnapshot,
    isReadOnlySnapshot,
    exitSharedSnapshot,
    saveSharedSnapshotToLocal,
    activeBoard,
    boardNotes,
    filteredNotes,
    availableTags,
    boardCounts,
    archivedNotes,
    trashedNotes,
    filters,
    setFilters,
    clearFilters: () =>
      setFilters({
        search: "",
        starredOnly: false,
        dueFilter: "all",
        colors: [],
        tags: [],
      }),
    setActiveBoard,
    createBoard,
    updateBoard,
    deleteBoard,
    setZoom,
    setTheme,
    setSortBy,
    createNote,
    updateNote,
    toggleChecklistItem,
    setChecklistItemIndent,
    resetNoteChecklist,
    toggleLockNote,
    duplicateNote,
    importAiNotes,
    saveNoteAsTemplate,
    deleteTemplate,
    recentlyCompletedNoteId,
    toggleStar,
    archiveNote,
    trashNote,
    restoreNote,
    permanentlyDeleteNote,
    emptyTrash,
    moveNote,
    importBackup,
    resetDemoData,
    cloudConfig,
    cloudSyncing,
    cloudError,
    updateCloudConfig,
    disconnectCloudConfig,
    checkCloudConnection,
    syncToCloud,
    restoreFromCloud,
  };
}
