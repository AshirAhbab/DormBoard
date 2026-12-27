"use client";

import { useRef, useState } from "react";
import { BoardCanvas } from "@/components/board/BoardCanvas";
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { FilterDrawer } from "@/components/layout/FilterDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { TopToolbar } from "@/components/layout/TopToolbar";
import { AchievementsModal } from "@/components/modals/AchievementsModal";
import { AiImportModal } from "@/components/modals/AiImportModal";
import { ArchiveTrashModal } from "@/components/modals/ArchiveTrashModal";
import { BoardManagerModal } from "@/components/modals/BoardManagerModal";
import { CommandPalette } from "@/components/modals/CommandPalette";
import { ImportExportModal } from "@/components/modals/ImportExportModal";
import { NoteEditorModal } from "@/components/modals/NoteEditorModal";
import { ShareSnapshotModal } from "@/components/modals/ShareSnapshotModal";
import { SkeletonBoard } from "@/components/ui/SkeletonBoard";
import {
  QuotaWarningBanner,
  SharedSnapshotBanner,
  ToastBanner,
} from "@/components/ui/ToastBanner";
import { useDormBoard, type NoteDraftInput } from "@/hooks/useDormBoard";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { ACHIEVEMENTS_CATALOG } from "@/lib/achievements";
import { BOARD_THEMES } from "@/lib/themes";
import type { NoteItem, StickyColor } from "@/types/dormboard";

export function DormBoardApp() {
  const {
    state,
    isHydrated,
    storageStats,
    storageError,
    quotaBannerDismissed,
    dismissQuotaBanner,
    undoCount,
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
    clearFilters,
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
  } = useDormBoard();

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Modal state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [defaultNoteColumnId, setDefaultNoteColumnId] = useState<string | undefined>(
    undefined
  );

  const [boardManagerOpen, setBoardManagerOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [backupTab, setBackupTab] = useState<"json" | "cloud">("json");
  const [shareOpen, setShareOpen] = useState(false);
  const [archiveTrashOpen, setArchiveTrashOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [aiImportOpen, setAiImportOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const openBackupModal = (tab: "json" | "cloud" = "json") => {
    setBackupTab(tab);
    setImportExportOpen(true);
  };

  const openNewNote = (columnId?: string) => {
    if (isReadOnlySnapshot) return;
    setEditingNote(null);
    setDefaultNoteColumnId(columnId);
    setNoteModalOpen(true);
  };

  const openEditNote = (note: NoteItem) => {
    if (isReadOnlySnapshot) return;
    setEditingNote(note);
    setDefaultNoteColumnId(note.columnId);
    setNoteModalOpen(true);
  };

  const closeAllOverlays = () => {
    setCommandPaletteOpen(false);
    setNoteModalOpen(false);
    setBoardManagerOpen(false);
    setImportExportOpen(false);
    setShareOpen(false);
    setArchiveTrashOpen(false);
    setFilterDrawerOpen(false);
    setAiImportOpen(false);
    setAchievementsOpen(false);
  };

  useKeyboardShortcuts({
    onCommandPalette: () => setCommandPaletteOpen((v) => !v),
    onNewNote: () => openNewNote(),
    onFocusSearch: () => {
      if (window.innerWidth < 640) {
        setMobileSearchOpen(true);
      } else {
        searchInputRef.current?.focus();
      }
    },
    onEscape: closeAllOverlays,
    onUndo: undo,
  });

  const handleToggleColorFilter = (color: StickyColor) => {
    setFilters((prev) => ({
      ...prev,
      colors: prev.colors.includes(color)
        ? prev.colors.filter((c) => c !== color)
        : [...prev.colors, color],
    }));
  };

  const handleToggleTagFilter = (tag: string) => {
    setFilters((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleSaveNote = (draft: NoteDraftInput, editingId?: string) => {
    if (editingId) {
      updateNote(editingId, draft);
    } else {
      createNote(draft);
    }
  };

  const handleCycleTheme = () => {
    const currentIdx = BOARD_THEMES.findIndex(
      (t) => t.id === (state.theme ?? "cork")
    );
    const next = BOARD_THEMES[(currentIdx + 1) % BOARD_THEMES.length];
    setTheme(next.id);
  };

  if (!isHydrated) {
    return <SkeletonBoard />;
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#FAF7F2]">
      {/* Desktop Left Sidebar (>1024px) */}
      <DesktopSidebar
        boards={state.boards}
        activeBoardId={activeBoard.id}
        boardCounts={boardCounts}
        availableTags={availableTags}
        filters={filters}
        storageStats={storageStats}
        cloudConnected={Boolean(cloudConfig)}
        theme={state.theme}
        achievementsUnlocked={state.achievements?.unlockedIds.length ?? 0}
        achievementsTotal={ACHIEVEMENTS_CATALOG.length}
        archivedCount={archivedNotes.length}
        trashedCount={trashedNotes.length}
        isReadOnly={isReadOnlySnapshot}
        onSelectBoard={setActiveBoard}
        onOpenBoardManager={() => setBoardManagerOpen(true)}
        onToggleTag={handleToggleTagFilter}
        onOpenAiImport={() => setAiImportOpen(true)}
        onOpenAchievements={() => setAchievementsOpen(true)}
        onThemeChange={setTheme}
        onOpenImportExport={(tab = "json") => openBackupModal(tab)}
        onOpenShare={() => setShareOpen(true)}
        onOpenArchiveTrash={() => setArchiveTrashOpen(true)}
      />

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        {/* Shared Snapshot Read-Only Banner */}
        {sharedSnapshot && (
          <SharedSnapshotBanner
            boardName={sharedSnapshot.board.name}
            exportedAt={sharedSnapshot.exportedAt}
            onSaveCopy={saveSharedSnapshotToLocal}
            onExit={exitSharedSnapshot}
          />
        )}

        {/* Storage Quota Warning / Error Banner */}
        <QuotaWarningBanner
          visible={storageStats.nearQuota && !quotaBannerDismissed}
          percentUsed={storageStats.percentOfQuota}
          errorMessage={storageError}
          onExportClick={() => openBackupModal("json")}
          onDismiss={dismissQuotaBanner}
        />

        {/* Desktop & Tablet Top Toolbar */}
        <TopToolbar
          activeBoard={activeBoard}
          filters={filters}
          availableTags={availableTags}
          zoom={state.zoom}
          theme={state.theme}
          sortBy={state.sortBy}
          achievementsCount={state.achievements?.unlockedIds.length ?? 0}
          undoCount={undoCount}
          storageStats={storageStats}
          isFilterDrawerOpen={filterDrawerOpen}
          isReadOnly={isReadOnlySnapshot}
          searchInputRef={searchInputRef}
          onSearchChange={(search) =>
            setFilters((prev) => ({ ...prev, search }))
          }
          onToggleStarred={() =>
            setFilters((prev) => ({
              ...prev,
              starredOnly: !prev.starredOnly,
            }))
          }
          onSetDueFilter={(dueFilter) =>
            setFilters((prev) => ({ ...prev, dueFilter }))
          }
          onToggleColor={handleToggleColorFilter}
          onToggleTag={handleToggleTagFilter}
          onClearFilters={clearFilters}
          onNewNote={() => openNewNote()}
          onOpenAiImport={() => setAiImportOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
          onOpenImportExport={() => openBackupModal("json")}
          onOpenShare={() => setShareOpen(true)}
          onUndo={undo}
          onZoomChange={setZoom}
          onThemeChange={setTheme}
          onSortChange={setSortBy}
          onViewModeChange={(viewMode) =>
            updateBoard(activeBoard.id, { viewMode })
          }
          onToggleFilterDrawer={() => setFilterDrawerOpen((v) => !v)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        />

        {/* Mobile Header (<640px) */}
        <MobileHeader
          boards={state.boards}
          activeBoard={activeBoard}
          filters={filters}
          availableTags={availableTags}
          searchOpen={mobileSearchOpen}
          isReadOnly={isReadOnlySnapshot}
          onToggleSearch={() => setMobileSearchOpen((v) => !v)}
          onSearchChange={(search) =>
            setFilters((prev) => ({ ...prev, search }))
          }
          onSelectBoard={setActiveBoard}
          onToggleStarred={() =>
            setFilters((prev) => ({
              ...prev,
              starredOnly: !prev.starredOnly,
            }))
          }
          onSetDueFilter={(dueFilter) =>
            setFilters((prev) => ({ ...prev, dueFilter }))
          }
          onToggleTag={handleToggleTagFilter}
          onClearFilters={clearFilters}
          onOpenFilterDrawer={() => setFilterDrawerOpen(true)}
          onOpenAiImport={() => setAiImportOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
        />

        {/* Corkboard / Column Canvas */}
        <BoardCanvas
          board={activeBoard}
          notes={filteredNotes}
          totalBoardNotesCount={boardNotes.length}
          filters={filters}
          zoom={state.zoom}
          theme={state.theme}
          isReadOnly={isReadOnlySnapshot}
          recentlyCompletedNoteId={recentlyCompletedNoteId}
          onZoomChange={setZoom}
          onQuickAdd={(colId) => openNewNote(colId)}
          onClearFilters={clearFilters}
          onToggleChecklist={toggleChecklistItem}
          onSetChecklistIndent={setChecklistItemIndent}
          onResetChecklist={resetNoteChecklist}
          onToggleLock={toggleLockNote}
          onDuplicate={duplicateNote}
          onSaveTemplate={saveNoteAsTemplate}
          onToggleStar={toggleStar}
          onChangeColor={(noteId, color) => updateNote(noteId, { color })}
          onEditNote={openEditNote}
          onMoveNote={moveNote}
          onArchive={archiveNote}
          onTrash={trashNote}
        />

        {/* Mobile Bottom Navigation Bar */}
        <MobileBottomNav
          storageStats={storageStats}
          activeTab={boardManagerOpen ? "lists" : "board"}
          isReadOnly={isReadOnlySnapshot}
          onSelectBoardTab={() => setBoardManagerOpen(false)}
          onOpenListsManager={() => setBoardManagerOpen(true)}
          onAddNote={() => openNewNote()}
          onOpenFilter={() => setFilterDrawerOpen(true)}
          onOpenBackup={() => openBackupModal("json")}
        />
      </div>

      {/* Tablet / Mobile Filter Drawer */}
      <FilterDrawer
        open={filterDrawerOpen}
        filters={filters}
        availableTags={availableTags}
        storageStats={storageStats}
        onClose={() => setFilterDrawerOpen(false)}
        onToggleColor={handleToggleColorFilter}
        onToggleTag={handleToggleTagFilter}
        onToggleStarred={() =>
          setFilters((prev) => ({ ...prev, starredOnly: !prev.starredOnly }))
        }
        onClearFilters={clearFilters}
      />

      {/* Modals (keyed to reset form state cleanly when opening/editing) */}
      {noteModalOpen && (
        <NoteEditorModal
          key={editingNote?.id ?? defaultNoteColumnId ?? "new"}
          open={noteModalOpen}
          editingNote={editingNote}
          defaultColumnId={defaultNoteColumnId}
          columns={activeBoard.columns}
          templates={state.templates}
          onDeleteTemplate={deleteTemplate}
          onClose={() => setNoteModalOpen(false)}
          onSave={handleSaveNote}
          onTrash={trashNote}
        />
      )}

      {aiImportOpen && (
        <AiImportModal
          open={aiImportOpen}
          board={activeBoard}
          onClose={() => setAiImportOpen(false)}
          onImportNotes={importAiNotes}
        />
      )}

      <AchievementsModal
        open={achievementsOpen}
        achievements={state.achievements}
        onClose={() => setAchievementsOpen(false)}
      />

      {boardManagerOpen && (
        <BoardManagerModal
          key={activeBoard.id}
          open={boardManagerOpen}
          boards={state.boards}
          activeBoard={activeBoard}
          onClose={() => setBoardManagerOpen(false)}
          onSelectBoard={setActiveBoard}
          onCreateBoard={createBoard}
          onUpdateBoard={updateBoard}
          onDeleteBoard={deleteBoard}
        />
      )}

      {importExportOpen && (
        <ImportExportModal
          key={`${state.notes.length === 0 ? "empty" : "has-notes"}_${backupTab}`}
          open={importExportOpen}
          initialTab={backupTab}
          state={state}
          storageStats={storageStats}
          cloudConfig={cloudConfig}
          cloudSyncing={cloudSyncing}
          cloudError={cloudError}
          onClose={() => setImportExportOpen(false)}
          onImport={importBackup}
          onResetDemo={resetDemoData}
          onSaveCloudConfig={updateCloudConfig}
          onDisconnectCloud={disconnectCloudConfig}
          onCheckCloudConnection={checkCloudConnection}
          onPushToCloud={syncToCloud}
          onRestoreFromCloud={restoreFromCloud}
        />
      )}

      <ShareSnapshotModal
        open={shareOpen}
        board={activeBoard}
        notes={boardNotes}
        onClose={() => setShareOpen(false)}
      />

      <ArchiveTrashModal
        open={archiveTrashOpen}
        archivedNotes={archivedNotes}
        trashedNotes={trashedNotes}
        boards={state.boards}
        onClose={() => setArchiveTrashOpen(false)}
        onRestore={restoreNote}
        onPermanentDelete={permanentlyDeleteNote}
        onEmptyTrash={emptyTrash}
      />

      {commandPaletteOpen && (
        <CommandPalette
          open={commandPaletteOpen}
          boards={state.boards}
          notes={state.notes}
          undoCount={undoCount}
          isReadOnly={isReadOnlySnapshot}
          onClose={() => setCommandPaletteOpen(false)}
          onSelectBoard={setActiveBoard}
          onEditNote={openEditNote}
          onNewNote={() => openNewNote()}
          onOpenAiImport={() => setAiImportOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
          onCycleTheme={handleCycleTheme}
          onUndo={undo}
          onOpenImportExport={() => openBackupModal("json")}
          onOpenShare={() => setShareOpen(true)}
          onOpenArchiveTrash={() => setArchiveTrashOpen(true)}
        />
      )}

      <ToastBanner toast={toast} onDismiss={dismissToast} onUndo={undo} />
    </div>
  );
}
