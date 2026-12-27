import type { AchievementsState, DormBoardStateV1 } from "@/types/dormboard";

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  emoji: string;
  check: (ctx: {
    state: DormBoardStateV1;
    totalTasksCompleted: number;
    cloudConnected: boolean;
  }) => boolean;
}

export const ACHIEVEMENTS_CATALOG: AchievementDefinition[] = [
  {
    id: "first_note",
    title: "First Pin",
    description: "Pin your very first sticky note to a board.",
    emoji: "📌",
    check: ({ state }) => state.notes.length >= 1,
  },
  {
    id: "tasks_10",
    title: "Momentum Builder",
    description: "Complete 10 checklist items.",
    emoji: "⚡",
    check: ({ totalTasksCompleted }) => totalTasksCompleted >= 10,
  },
  {
    id: "tasks_50",
    title: "Task Crusher",
    description: "Complete 50 checklist items.",
    emoji: "🔥",
    check: ({ totalTasksCompleted }) => totalTasksCompleted >= 50,
  },
  {
    id: "tasks_100",
    title: "Century Club",
    description: "Complete 100 checklist items.",
    emoji: "🏆",
    check: ({ totalTasksCompleted }) => totalTasksCompleted >= 100,
  },
  {
    id: "note_100_pct",
    title: "Clean Sweep",
    description: "Finish every checklist item on a sticky note (100%).",
    emoji: "✅",
    check: ({ state }) =>
      state.notes.some(
        (n) =>
          n.status === "active" &&
          n.checklist.length > 0 &&
          n.checklist.every((c) => c.done)
      ),
  },
  {
    id: "boards_3",
    title: "Board Architect",
    description: "Organize across 3 or more boards.",
    emoji: "🗂️",
    check: ({ state }) => state.boards.length >= 3,
  },
  {
    id: "template_maker",
    title: "Template Maker",
    description: "Save a reusable sticky note template.",
    emoji: "🧩",
    check: ({ state }) => (state.templates?.length ?? 0) >= 1,
  },
  {
    id: "cloud_synced",
    title: "Cloud Backed Up",
    description: "Connect your own storage API for safe multi-device sync.",
    emoji: "☁️",
    check: ({ cloudConnected }) => cloudConnected,
  },
];

export function createEmptyAchievements(): AchievementsState {
  return {
    unlockedIds: [],
    totalTasksCompleted: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}

export function evaluateAchievements(
  state: DormBoardStateV1,
  current: AchievementsState | undefined,
  options?: { deltaCompleted?: number; cloudConnected?: boolean }
): {
  nextAchievements: AchievementsState;
  newlyUnlocked: AchievementDefinition[];
} {
  const base = current ?? createEmptyAchievements();
  const totalTasksCompleted = Math.max(
    0,
    base.totalTasksCompleted + (options?.deltaCompleted ?? 0)
  );
  const existingSet = new Set(base.unlockedIds);
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const def of ACHIEVEMENTS_CATALOG) {
    if (
      !existingSet.has(def.id) &&
      def.check({
        state,
        totalTasksCompleted,
        cloudConnected: Boolean(options?.cloudConnected),
      })
    ) {
      existingSet.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  return {
    nextAchievements: {
      unlockedIds: Array.from(existingSet),
      totalTasksCompleted,
      lastUpdatedAt: new Date().toISOString(),
    },
    newlyUnlocked,
  };
}
