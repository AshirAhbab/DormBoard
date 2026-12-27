import { migrateToLatestState } from "@/lib/migrations";
import { createInitialEmptyState } from "@/lib/seed";
import { formatBytes, getUtf16ByteSize } from "@/lib/utils";
import type { DormBoardStateV1, StorageStats } from "@/types/dormboard";

export const STORAGE_KEY = "dormboard:v1";
export const LEGACY_STORAGE_KEYS = ["dormboard:v0", "dormboard"];
export const ESTIMATED_QUOTA_BYTES = 5 * 1024 * 1024; // 5 MB conservative browser limit
export const QUOTA_WARN_RATIO = 0.75;

export function calculateStorageStats(
  rawSerialized: string,
  quotaExceeded = false
): StorageStats {
  const bytes = getUtf16ByteSize(rawSerialized);
  const percentOfQuota = Math.min(
    100,
    Math.round((bytes / ESTIMATED_QUOTA_BYTES) * 100)
  );
  return {
    bytes,
    formatted: formatBytes(bytes),
    percentOfQuota,
    nearQuota: quotaExceeded || bytes >= ESTIMATED_QUOTA_BYTES * QUOTA_WARN_RATIO,
    quotaExceeded,
  };
}

export function loadDormBoardState(): {
  state: DormBoardStateV1;
  stats: StorageStats;
  recoveredFromError?: string;
} {
  if (typeof window === "undefined") {
    const empty = createInitialEmptyState();
    return {
      state: empty,
      stats: calculateStorageStats(JSON.stringify(empty)),
    };
  }

  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const legacyRaw = window.localStorage.getItem(legacyKey);
        if (legacyRaw) {
          raw = legacyRaw;
          break;
        }
      }
    }

    if (!raw) {
      const empty = createInitialEmptyState();
      const serialized = JSON.stringify(empty);
      saveDormBoardRaw(serialized);
      return {
        state: empty,
        stats: calculateStorageStats(serialized),
      };
    }

    const parsed = JSON.parse(raw) as unknown;
    const migrated = migrateToLatestState(parsed);
    const serialized = JSON.stringify(migrated);
    return {
      state: migrated,
      stats: calculateStorageStats(serialized),
    };
  } catch (error) {
    const empty = createInitialEmptyState();
    const serialized = JSON.stringify(empty);
    return {
      state: empty,
      stats: calculateStorageStats(serialized),
      recoveredFromError:
        error instanceof Error
          ? `Recovered from corrupted local data (${error.message}).`
          : "Recovered from corrupted local data.",
    };
  }
}

export function saveDormBoardRaw(serialized: string): {
  ok: boolean;
  stats: StorageStats;
  error?: string;
} {
  if (typeof window === "undefined") {
    return { ok: true, stats: calculateStorageStats(serialized) };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, stats: calculateStorageStats(serialized, false) };
  } catch (error) {
    const isQuota =
      error instanceof DOMException &&
      (error.name === "QuotaExceededError" ||
        error.name === "NS_ERROR_DOM_QUOTA_REACHED");
    return {
      ok: false,
      stats: calculateStorageStats(serialized, isQuota),
      error: isQuota
        ? "Browser storage quota exceeded! Export a JSON backup and archive or delete old notes."
        : "Unable to save to browser storage.",
    };
  }
}

export function saveDormBoardState(state: DormBoardStateV1) {
  return saveDormBoardRaw(JSON.stringify(state));
}
