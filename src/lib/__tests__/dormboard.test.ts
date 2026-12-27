import assert from "node:assert/strict";
import test from "node:test";
import { evaluateAchievements } from "../achievements";
import { AI_DEMO_JSON, parseAiNotesJson } from "../aiImport";
import { shouldApplyPulledState } from "../cloudSync";
import { mergeImportedState, migrateToLatestState } from "../migrations";
import { createInitialEmptyState, createSeedState } from "../seed";
import { decodeBoardSnapshot, encodeBoardSnapshot } from "../share";
import { calculateStorageStats } from "../storage";
import { getNoteProgress, isDueToday, isOverdue, parseTagsInput } from "../utils";

test("createInitialEmptyState starts with zero notes and one clean board", () => {
  const empty = createInitialEmptyState();
  assert.equal(empty.version, 1);
  assert.equal(empty.boards.length, 1);
  assert.equal(empty.notes.length, 0);
  assert.equal(empty.activeBoardId, empty.boards[0].id);
});

test("migrateToLatestState migrates unversioned v0 payload and sanitizes tags/colors", () => {
  const migrated = migrateToLatestState({
    boards: [
      {
        id: "b1",
        name: "My Dorm",
        columns: [{ id: "c1", title: "Queue", order: 0 }],
      },
    ],
    notes: [
      {
        id: "n1",
        boardId: "b1",
        columnId: "missing-col",
        title: "Buy soap",
        color: "neon-pink",
        tags: ["Room304", "#Errands", "room304"],
        checklist: [
          { text: "Dish soap", done: true, indent: 1 },
          { text: "Sponge", done: true, indent: 1 },
          { text: "   ", done: false },
        ],
      },
    ],
  });

  assert.equal(migrated.version, 1);
  assert.equal(migrated.activeBoardId, "b1");
  assert.equal(migrated.notes[0].columnId, "c1");
  assert.equal(migrated.notes[0].color, "yellow");
  assert.deepEqual(migrated.notes[0].tags, ["#room304", "#errands"]);
  assert.equal(migrated.notes[0].checklist.length, 2);
  // First item cannot be indented, second preserves sub-checklist indent
  assert.equal(migrated.notes[0].checklist[0].indent, 0);
  assert.equal(migrated.notes[0].checklist[1].indent, 1);
});

test("migrateToLatestState rejects future versions and non-object inputs", () => {
  assert.throws(() => migrateToLatestState(null), /Invalid backup format/);
  assert.throws(
    () => migrateToLatestState({ version: 99, boards: [], notes: [] }),
    /Unsupported backup version/
  );
});

test("mergeImportedState merges new boards and prefers newer note updates", () => {
  const base = createSeedState();
  const incoming = createSeedState();
  incoming.boards = [
    {
      ...incoming.boards[0],
      id: "board_extra",
      name: "Extra Board",
    },
  ];
  incoming.notes = [
    {
      ...base.notes[0],
      title: "Updated Lab Assignment",
      updatedAt: "2027-01-01T00:00:00.000Z",
    },
  ];

  const merged = mergeImportedState(base, incoming);
  assert.equal(merged.boards.length, base.boards.length + 1);
  const updatedNote = merged.notes.find((n) => n.id === base.notes[0].id);
  assert.equal(updatedNote?.title, "Updated Lab Assignment");
});

test("mergeImportedState into fresh empty browser restores all boards, metadata, activeBoardId, and notes", () => {
  const emptyBrowser = createInitialEmptyState();
  const backup = createSeedState();
  backup.activeBoardId = backup.boards[2].id;
  backup.boards[0] = {
    ...backup.boards[0],
    name: "Room 304 Custom",
    icon: "🏠",
    viewMode: "grid",
    columns: [{ id: "c_custom", title: "Backlog", order: 0 }],
  };
  backup.notes = [
    ...backup.notes,
    {
      ...backup.notes[0],
      id: "note_archived",
      status: "archived",
    },
    {
      ...backup.notes[0],
      id: "note_trashed",
      status: "trashed",
    },
  ];

  const restored = mergeImportedState(emptyBrowser, backup);
  assert.equal(restored.boards.length, backup.boards.length);
  assert.equal(restored.notes.length, backup.notes.length);
  assert.equal(restored.activeBoardId, backup.activeBoardId);
  assert.equal(restored.boards[0].name, "Room 304 Custom");
  assert.equal(restored.boards[0].viewMode, "grid");
  assert.deepEqual(restored.boards[0].columns.map((c) => c.title), ["Backlog"]);
});

test("encodeBoardSnapshot and decodeBoardSnapshot round-trip active board notes", () => {
  const seed = createSeedState();
  const board = seed.boards[0];
  const { hash, compressedLength } = encodeBoardSnapshot(board, seed.notes);

  assert.ok(hash.startsWith("#board="));
  assert.ok(compressedLength > 20);

  const decoded = decodeBoardSnapshot(hash);
  assert.ok(decoded !== null);
  assert.equal(decoded?.board.name, board.name);
  const expectedCount = seed.notes.filter(
    (n) => n.boardId === board.id && n.status === "active"
  ).length;
  assert.equal(decoded?.notes.length, expectedCount);
});

test("decodeBoardSnapshot returns null on malformed hashes", () => {
  assert.equal(decodeBoardSnapshot(""), null);
  assert.equal(decodeBoardSnapshot("#other=123"), null);
  assert.equal(decodeBoardSnapshot("#board=%%%invalid%%%"), null);
});

test("parseTagsInput normalizes hashtags and removes duplicates", () => {
  assert.deepEqual(parseTagsInput("room304, #Academics  ROOM304, #"), [
    "#room304",
    "#academics",
  ]);
});

test("calculateStorageStats flags near-quota payloads", () => {
  const small = calculateStorageStats("hello");
  assert.equal(small.nearQuota, false);
  const exceeded = calculateStorageStats("hello", true);
  assert.equal(exceeded.nearQuota, true);
  assert.equal(exceeded.quotaExceeded, true);
});

test("shouldApplyPulledState applies newer remote notes or replaces untouched empty workspace", () => {
  const emptyLocal = createInitialEmptyState();
  const olderRemote = createSeedState();
  olderRemote.lastModified = "2020-01-01T00:00:00.000Z";
  assert.equal(shouldApplyPulledState(emptyLocal, olderRemote), true);

  const populatedLocal = createSeedState();
  populatedLocal.lastModified = "2026-12-27T12:00:00.000Z";

  // Same boards & notes -> no update
  assert.equal(shouldApplyPulledState(populatedLocal, { ...populatedLocal }), false);

  // Older remote -> do not overwrite newer local edits
  const staleRemote = createSeedState();
  staleRemote.lastModified = "2026-12-27T11:00:00.000Z";
  staleRemote.notes[0] = { ...staleRemote.notes[0], title: "Stale" };
  assert.equal(shouldApplyPulledState(populatedLocal, staleRemote), false);

  // Newer remote -> apply update
  const newerRemote = createSeedState();
  newerRemote.lastModified = "2026-12-27T13:00:00.000Z";
  newerRemote.notes[0] = { ...newerRemote.notes[0], title: "Updated from Phone" };
  assert.equal(shouldApplyPulledState(populatedLocal, newerRemote), true);
});

test("parseAiNotesJson strips markdown code fences and creates sanitized notes", () => {
  const empty = createInitialEmptyState();
  const board = empty.boards[0];
  const aiOutput = [
    "```json",
    JSON.stringify({
      notes: [
        {
          title: "AI Generated Plan",
          emoji: "🤖",
          color: "mint",
          tags: ["ai", "#plan"],
          completionBadge: { emoji: "🚀", label: "Launched" },
          checklist: [
            { text: "Step 1", done: false, indent: 0 },
            { text: "Sub-step 1a", done: false, indent: 1 },
          ],
        },
      ],
    }),
    "```",
  ].join("\n");

  const parsed = parseAiNotesJson(aiOutput, board, board.columns[0].id);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, "AI Generated Plan");
  assert.equal(parsed[0].checklist[1].indent, 1);
  assert.equal(parsed[0].completionBadge?.label, "Launched");

  const demoParsed = parseAiNotesJson(AI_DEMO_JSON, board, board.columns[0].id);
  assert.equal(demoParsed.length, 1);
  assert.equal(demoParsed[0].title, "CS 301 Lab Assignment");
  assert.equal(demoParsed[0].dueDateISO, "2026-12-29");
  assert.equal(demoParsed[0].assignee, "Nadia");
});

test("evaluateAchievements unlocks milestones and tracks task progress", () => {
  const state = createSeedState();
  const { nextAchievements, newlyUnlocked } = evaluateAchievements(
    state,
    undefined,
    { deltaCompleted: 12, cloudConnected: true }
  );
  assert.equal(nextAchievements.totalTasksCompleted, 12);
  assert.ok(nextAchievements.unlockedIds.includes("first_note"));
  assert.ok(nextAchievements.unlockedIds.includes("tasks_10"));
  assert.ok(nextAchievements.unlockedIds.includes("boards_3"));
  assert.ok(nextAchievements.unlockedIds.includes("cloud_synced"));
  assert.ok(newlyUnlocked.length >= 4);
});

test("getNoteProgress and due-date helpers compute completion and due flags accurately", () => {
  const seed = createSeedState();
  const note = seed.notes[0]; // 1 done of 3
  const progress = getNoteProgress(note);
  assert.equal(progress.done, 1);
  assert.equal(progress.total, 3);
  assert.equal(progress.percent, 33);
  assert.equal(progress.isComplete, false);

  assert.equal(isDueToday("2026-12-27", "2026-12-27"), true);
  assert.equal(isOverdue("2026-12-26", "2026-12-27"), true);
  assert.equal(isOverdue("2026-12-28", "2026-12-27"), false);
});
