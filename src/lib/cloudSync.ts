import { isUntouchedEmptyWorkspace, migrateToLatestState } from "@/lib/migrations";
import type { DormBoardStateV1 } from "@/types/dormboard";

export type CloudProviderId = "upstash" | "supabase" | "jsonbin" | "custom";

export interface CloudSyncConfig {
  provider: CloudProviderId;
  endpointUrl: string;
  apiKey: string;
  resourceId: string;
  customHeaderName?: string;
  autoSync: boolean;
  autoPullOnOpen?: boolean;
  lastSyncedAt?: string;
}

export function getContentSyncSignature(state: DormBoardStateV1): string {
  return JSON.stringify({
    boards: state.boards,
    notes: state.notes,
    templates: state.templates ?? [],
    theme: state.theme ?? "cork",
    sortBy: state.sortBy ?? "manual",
    achievements: state.achievements?.unlockedIds ?? [],
    totalTasksCompleted: state.achievements?.totalTasksCompleted ?? 0,
  });
}

export function shouldApplyPulledState(
  local: DormBoardStateV1,
  remote: DormBoardStateV1
): boolean {
  if (getContentSyncSignature(local) === getContentSyncSignature(remote)) {
    return false;
  }
  if (isUntouchedEmptyWorkspace(local)) {
    return (
      remote.notes.length > 0 ||
      remote.boards.length > 1 ||
      remote.boards[0]?.name !== "Main Board"
    );
  }
  return remote.lastModified > local.lastModified;
}

export const CLOUD_CONFIG_STORAGE_KEY = "dormboard:cloud:v1";

export function loadCloudSyncConfig(): CloudSyncConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CLOUD_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudSyncConfig>;
    if (!parsed || typeof parsed !== "object" || !parsed.provider) return null;
    return {
      provider: parsed.provider,
      endpointUrl: parsed.endpointUrl ?? "",
      apiKey: parsed.apiKey ?? "",
      resourceId: parsed.resourceId ?? "",
      customHeaderName: parsed.customHeaderName ?? "Authorization",
      autoSync: Boolean(parsed.autoSync),
      autoPullOnOpen: parsed.autoPullOnOpen !== false,
      lastSyncedAt: parsed.lastSyncedAt,
    };
  } catch {
    return null;
  }
}

export function saveCloudSyncConfig(config: CloudSyncConfig): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLOUD_CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function clearCloudSyncConfig(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(CLOUD_CONFIG_STORAGE_KEY);
}

function cleanBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export interface CloudConnectionStatus {
  hasBackup: boolean;
  boardCount?: number;
  noteCount?: number;
  message: string;
}

export async function pushStateToCloud(
  config: CloudSyncConfig,
  state: DormBoardStateV1,
  options?: { keepalive?: boolean }
): Promise<void> {
  const key = config.apiKey.trim();
  const resource = config.resourceId.trim();
  const baseUrl = cleanBaseUrl(config.endpointUrl);

  const buildFetchOpts = (
    method: string,
    headers: Record<string, string>,
    body: string
  ): RequestInit => ({
    method,
    cache: "no-store",
    keepalive: Boolean(options?.keepalive && body.length <= 60_000),
    headers,
    body,
  });

  if (config.provider === "upstash") {
    if (!baseUrl || !key) {
      throw new Error("Upstash REST URL and Token are required.");
    }
    const keyName = encodeURIComponent(resource || "dormboard:backup");
    const res = await fetch(
      `${baseUrl}/set/${keyName}`,
      buildFetchOpts(
        "POST",
        {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        JSON.stringify(state)
      )
    );
    if (!res.ok) {
      throw new Error(`Upstash save failed (HTTP ${res.status}).`);
    }
    return;
  }

  if (config.provider === "supabase") {
    if (!baseUrl || !key) {
      throw new Error("Supabase Project URL and API Key are required.");
    }
    const syncId = resource || "default";
    const res = await fetch(
      `${baseUrl}/rest/v1/dormboard_backups?on_conflict=id`,
      buildFetchOpts(
        "POST",
        {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        JSON.stringify({
          id: syncId,
          payload: state,
          updated_at: new Date().toISOString(),
        })
      )
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Supabase save failed (HTTP ${res.status}). ${detail.slice(0, 120)}`
      );
    }
    return;
  }

  if (config.provider === "jsonbin") {
    if (!resource || !key) {
      throw new Error("JSONBin Bin ID and API Key are required.");
    }
    const isMasterKey = key.startsWith("$2a$") || key.startsWith("$2b$");
    const authHeaders: Record<string, string> = isMasterKey
      ? { "X-Master-Key": key }
      : { "X-Access-Key": key };
    const res = await fetch(
      `https://api.jsonbin.io/v3/b/${encodeURIComponent(resource)}`,
      buildFetchOpts(
        "PUT",
        {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        JSON.stringify(state)
      )
    );
    if (!res.ok) {
      throw new Error(`JSONBin save failed (HTTP ${res.status}).`);
    }
    return;
  }

  // Custom REST endpoint
  if (!baseUrl) {
    throw new Error("Custom API Endpoint URL is required.");
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (key) {
    const headerName = (config.customHeaderName || "Authorization").trim();
    headers[headerName] =
      headerName.toLowerCase() === "authorization" &&
      !key.toLowerCase().startsWith("bearer ")
        ? `Bearer ${key}`
        : key;
  }
  const res = await fetch(
    baseUrl,
    buildFetchOpts("PUT", headers, JSON.stringify(state))
  );
  if (!res.ok) {
    throw new Error(`Custom API save failed (HTTP ${res.status}).`);
  }
}

export async function pullStateFromCloud(
  config: CloudSyncConfig
): Promise<DormBoardStateV1> {
  const key = config.apiKey.trim();
  const resource = config.resourceId.trim();
  const baseUrl = cleanBaseUrl(config.endpointUrl);

  if (config.provider === "upstash") {
    if (!baseUrl || !key) {
      throw new Error("Upstash REST URL and Token are required.");
    }
    const keyName = encodeURIComponent(resource || "dormboard:backup");
    const res = await fetch(`${baseUrl}/get/${keyName}`, {
      method: "GET",
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${key}`,
      },
    });
    if (!res.ok) {
      throw new Error(`Upstash restore failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { result?: unknown };
    if (!data || data.result === null || data.result === undefined) {
      throw new Error("No backup found under that key in Upstash.");
    }
    const rawPayload =
      typeof data.result === "string" ? JSON.parse(data.result) : data.result;
    return migrateToLatestState(rawPayload);
  }

  if (config.provider === "supabase") {
    if (!baseUrl || !key) {
      throw new Error("Supabase Project URL and API Key are required.");
    }
    const syncId = encodeURIComponent(resource || "default");
    const res = await fetch(
      `${baseUrl}/rest/v1/dormboard_backups?id=eq.${syncId}&select=payload`,
      {
        method: "GET",
        cache: "no-store",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase restore failed (HTTP ${res.status}).`);
    }
    const rows = (await res.json()) as { payload?: unknown }[];
    if (!Array.isArray(rows) || rows.length === 0 || !rows[0].payload) {
      throw new Error("No backup row found for that Sync ID in Supabase.");
    }
    return migrateToLatestState(rows[0].payload);
  }

  if (config.provider === "jsonbin") {
    if (!resource || !key) {
      throw new Error("JSONBin Bin ID and API Key are required.");
    }
    const isMasterKey = key.startsWith("$2a$") || key.startsWith("$2b$");
    const authHeaders: Record<string, string> = isMasterKey
      ? { "X-Master-Key": key }
      : { "X-Access-Key": key };
    const res = await fetch(
      `https://api.jsonbin.io/v3/b/${encodeURIComponent(resource)}/latest`,
      {
        method: "GET",
        cache: "no-store",
        headers: authHeaders,
      }
    );
    if (!res.ok) {
      throw new Error(`JSONBin restore failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { record?: unknown };
    return migrateToLatestState(data?.record ?? data);
  }

  // Custom REST endpoint
  if (!baseUrl) {
    throw new Error("Custom API Endpoint URL is required.");
  }
  const headers: Record<string, string> = {};
  if (key) {
    const headerName = (config.customHeaderName || "Authorization").trim();
    headers[headerName] =
      headerName.toLowerCase() === "authorization" &&
      !key.toLowerCase().startsWith("bearer ")
        ? `Bearer ${key}`
        : key;
  }
  const res = await fetch(baseUrl, {
    method: "GET",
    cache: "no-store",
    headers,
  });
  if (!res.ok) {
    throw new Error(`Custom API restore failed (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as unknown;
  return migrateToLatestState(data);
}

export async function testCloudConnection(
  config: CloudSyncConfig
): Promise<CloudConnectionStatus> {
  const key = config.apiKey.trim();
  const resource = config.resourceId.trim();
  const baseUrl = cleanBaseUrl(config.endpointUrl);

  if (config.provider === "upstash") {
    if (!baseUrl || !key) {
      throw new Error("Enter your Upstash REST URL and REST Token first.");
    }
    const keyName = encodeURIComponent(resource || "dormboard:backup");
    const res = await fetch(`${baseUrl}/get/${keyName}`, {
      method: "GET",
      cache: "no-store",
      headers: { Authorization: `Bearer ${key}` },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error("Invalid Upstash REST Token (HTTP 401 Unauthorized).");
    }
    if (!res.ok) {
      throw new Error(`Upstash connection failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { result?: unknown };
    if (data?.result === null || data?.result === undefined) {
      return {
        hasBackup: false,
        message: "Connected to Upstash! Storage is empty and ready for backup.",
      };
    }
    try {
      const parsed = migrateToLatestState(
        typeof data.result === "string" ? JSON.parse(data.result) : data.result
      );
      return {
        hasBackup: true,
        boardCount: parsed.boards.length,
        noteCount: parsed.notes.length,
        message: `Connected! Found backup (${parsed.boards.length} board(s), ${parsed.notes.length} note(s)).`,
      };
    } catch {
      return {
        hasBackup: false,
        message: "Connected to Upstash! Key exists (non-DormBoard value will be overwritten on push).",
      };
    }
  }

  if (config.provider === "supabase") {
    if (!baseUrl || !key) {
      throw new Error("Enter your Supabase Project URL and API Key first.");
    }
    const syncId = encodeURIComponent(resource || "default");
    const res = await fetch(
      `${baseUrl}/rest/v1/dormboard_backups?id=eq.${syncId}&select=payload`,
      {
        method: "GET",
        cache: "no-store",
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      }
    );
    if (res.status === 401 || res.status === 403) {
      throw new Error("Invalid Supabase API Key or RLS policy blocked access.");
    }
    if (res.status === 404) {
      throw new Error(
        "Connected to Supabase URL, but table 'dormboard_backups' does not exist yet. Run the SQL setup snippet below first."
      );
    }
    if (!res.ok) {
      throw new Error(`Supabase connection failed (HTTP ${res.status}).`);
    }
    const rows = (await res.json()) as { payload?: unknown }[];
    if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.payload) {
      return {
        hasBackup: false,
        message: "Connected to Supabase! Ready for your first backup.",
      };
    }
    const parsed = migrateToLatestState(rows[0].payload);
    return {
      hasBackup: true,
      boardCount: parsed.boards.length,
      noteCount: parsed.notes.length,
      message: `Connected! Found backup (${parsed.boards.length} board(s), ${parsed.notes.length} note(s)).`,
    };
  }

  if (config.provider === "jsonbin") {
    if (!resource || !key) {
      throw new Error("Enter your JSONBin Bin ID and API Key first.");
    }
    const isMasterKey = key.startsWith("$2a$") || key.startsWith("$2b$");
    const authHeaders: Record<string, string> = isMasterKey
      ? { "X-Master-Key": key }
      : { "X-Access-Key": key };
    const res = await fetch(
      `https://api.jsonbin.io/v3/b/${encodeURIComponent(resource)}/latest`,
      { method: "GET", cache: "no-store", headers: authHeaders }
    );
    if (res.status === 401 || res.status === 403) {
      throw new Error("Invalid JSONBin API Key (HTTP 401/403).");
    }
    if (res.status === 404) {
      throw new Error("JSONBin Bin ID not found (HTTP 404).");
    }
    if (!res.ok) {
      throw new Error(`JSONBin connection failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { record?: unknown };
    try {
      const parsed = migrateToLatestState(data?.record ?? data);
      return {
        hasBackup: true,
        boardCount: parsed.boards.length,
        noteCount: parsed.notes.length,
        message: `Connected! Found backup (${parsed.boards.length} board(s), ${parsed.notes.length} note(s)).`,
      };
    } catch {
      return {
        hasBackup: false,
        message: "Connected to JSONBin! Bin is reachable and ready for backup.",
      };
    }
  }

  if (!baseUrl) {
    throw new Error("Enter your Custom API Endpoint URL first.");
  }
  const headers: Record<string, string> = {};
  if (key) {
    const headerName = (config.customHeaderName || "Authorization").trim();
    headers[headerName] =
      headerName.toLowerCase() === "authorization" &&
      !key.toLowerCase().startsWith("bearer ")
        ? `Bearer ${key}`
        : key;
  }
  const res = await fetch(baseUrl, { method: "GET", cache: "no-store", headers });
  if (res.status === 404) {
    return {
      hasBackup: false,
      message: "Endpoint reachable (404 empty). Ready to push first backup.",
    };
  }
  if (!res.ok) {
    throw new Error(`Custom API check failed (HTTP ${res.status}).`);
  }
  try {
    const parsed = migrateToLatestState((await res.json()) as unknown);
    return {
      hasBackup: true,
      boardCount: parsed.boards.length,
      noteCount: parsed.notes.length,
      message: `Connected! Found backup (${parsed.boards.length} board(s), ${parsed.notes.length} note(s)).`,
    };
  } catch {
    return {
      hasBackup: false,
      message: "Endpoint reachable! Ready to push backup.",
    };
  }
}
