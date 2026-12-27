"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  PlugZap,
  RotateCcw,
  ShieldCheck,
  Unlink,
  Upload,
  X,
} from "lucide-react";
import { PrivacyBadge } from "@/components/ui/PrivacyBadge";
import type {
  CloudConnectionStatus,
  CloudProviderId,
  CloudSyncConfig,
} from "@/lib/cloudSync";
import type { DormBoardStateV1, StorageStats } from "@/types/dormboard";

interface ImportExportModalProps {
  open: boolean;
  initialTab?: "json" | "cloud";
  state: DormBoardStateV1;
  storageStats: StorageStats;
  cloudConfig: CloudSyncConfig | null;
  cloudSyncing: boolean;
  cloudError: string | null;
  onClose: () => void;
  onImport: (rawJson: string, mode: "merge" | "replace") => void;
  onResetDemo: () => void;
  onSaveCloudConfig: (config: CloudSyncConfig) => void;
  onDisconnectCloud: () => void;
  onCheckCloudConnection: (
    config: CloudSyncConfig
  ) => Promise<CloudConnectionStatus>;
  onPushToCloud: (config: CloudSyncConfig) => Promise<void>;
  onRestoreFromCloud: (
    config: CloudSyncConfig,
    mode: "replace" | "merge"
  ) => Promise<void>;
}

const PROVIDER_META: Record<
  CloudProviderId,
  {
    label: string;
    endpointLabel: string;
    endpointPlaceholder: string;
    resourceLabel: string;
    resourcePlaceholder: string;
    keyLabel: string;
    keyPlaceholder: string;
    freeNote: string;
    setupSteps: string[];
  }
> = {
  upstash: {
    label: "Upstash Redis",
    endpointLabel: "Upstash REST URL",
    endpointPlaceholder: "https://us1-your-db.upstash.io",
    resourceLabel: "Storage Key Name",
    resourcePlaceholder: "dormboard:backup",
    keyLabel: "REST Token (or Read/Rotated Token)",
    keyPlaceholder: "AXxxxx...",
    freeNote: "Free 250 MB & 500K commands/mo · No SQL setup · Browser CORS ready",
    setupSteps: [
      "Sign up free at console.upstash.com (no credit card needed) and click Create Database (pick any region).",
      "Open your database page, scroll to REST API, and copy UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
      "Paste them below (keep Storage Key Name as dormboard:backup, or pick your own name) and click Check Connection.",
      "Keep Auto-sync ON and click Save Key & Push Notes once. Future edits back up automatically!",
      "After clearing your browser: enter the same REST URL + Key Name with the same token (or a newly rotated token from Upstash) and click Restore from API.",
    ],
  },
  supabase: {
    label: "Supabase REST",
    endpointLabel: "Supabase Project URL",
    endpointPlaceholder: "https://xyzcompany.supabase.co",
    resourceLabel: "Sync Row ID",
    resourcePlaceholder: "dorm-304",
    keyLabel: "API Key (anon or rotated key)",
    keyPlaceholder: "eyJhbGciOiJI...",
    freeNote: "Free 500 MB database · Supports multiple keys for same storage",
    setupSteps: [
      "Create a free project at supabase.com, then open SQL Editor and run the 4-line table setup snippet shown below.",
      "Go to Project Settings → API and copy your Project URL and anon public key (or another valid API key).",
      "Paste them below, choose a Sync Row ID (e.g. dorm-304), and click Check Connection.",
      "Keep Auto-sync ON and click Save Key & Push Notes. After clearing your browser, enter the same Project URL + Sync Row ID with the same or rotated key and click Restore from API.",
    ],
  },
  jsonbin: {
    label: "JSONBin.io",
    endpointLabel: "",
    endpointPlaceholder: "",
    resourceLabel: "Bin ID",
    resourcePlaceholder: "676f1234abcd5678ef901234",
    keyLabel: "Master Key or Access Key",
    keyPlaceholder: "$2a$10$...",
    freeNote: "Free 10,000 requests · Create multiple Access Keys for same Bin",
    setupSteps: [
      "Sign up at jsonbin.io, click Create a Bin (paste {} as initial JSON), and copy the Bin ID from the URL.",
      "Open API Keys in JSONBin and copy your X-Master-Key or create a dedicated X-Access-Key for that Bin.",
      "Paste Bin ID + Key below, click Check Connection, keep Auto-sync ON, and click Save Key & Push Notes.",
      "After clearing your browser: enter the same Bin ID with the same key or another Access Key for that Bin and click Restore from API.",
    ],
  },
  custom: {
    label: "Custom REST API",
    endpointLabel: "Endpoint URL (GET to restore, PUT to save)",
    endpointPlaceholder: "https://your-worker.workers.dev/dormboard",
    resourceLabel: "Auth Header Name",
    resourcePlaceholder: "Authorization",
    keyLabel: "API Key / Bearer Token (optional)",
    keyPlaceholder: "your-secret-token",
    freeNote: "Works with Cloudflare Workers, PocketBase, or your own server",
    setupSteps: [
      "Deploy any CORS-enabled endpoint (e.g. Cloudflare Worker + KV) that accepts GET (returns JSON) and PUT (stores JSON body).",
      "Enter the HTTPS endpoint URL, auth header name (default Authorization), and your token.",
      "Click Check Connection, turn on Auto-sync, and click Save Key & Push Notes.",
    ],
  },
};

const SUPABASE_SQL = `create table if not exists dormboard_backups (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz default now()
);
alter table dormboard_backups enable row level security;
create policy "dormboard_rw" on dormboard_backups for all using (true) with check (true);`;

export function ImportExportModal({
  open,
  initialTab = "json",
  state,
  storageStats,
  cloudConfig,
  cloudSyncing,
  cloudError,
  onClose,
  onImport,
  onResetDemo,
  onSaveCloudConfig,
  onDisconnectCloud,
  onCheckCloudConnection,
  onPushToCloud,
  onRestoreFromCloud,
}: ImportExportModalProps) {
  const [activeTab, setActiveTab] = useState<"json" | "cloud">(initialTab);
  const [importMode, setImportMode] = useState<"merge" | "replace">(() =>
    state.notes.length === 0 ? "replace" : "merge"
  );
  const [pasteJson, setPasteJson] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cloud API state (saved only in browser localStorage)
  const [provider, setProvider] = useState<CloudProviderId>(
    cloudConfig?.provider ?? "upstash"
  );
  const [endpointUrl, setEndpointUrl] = useState(cloudConfig?.endpointUrl ?? "");
  const [resourceId, setResourceId] = useState(
    cloudConfig?.resourceId ??
      (cloudConfig?.provider === "upstash" || !cloudConfig
        ? "dormboard:backup"
        : "")
  );
  const [apiKey, setApiKey] = useState(cloudConfig?.apiKey ?? "");
  const [autoSync, setAutoSync] = useState(cloudConfig?.autoSync ?? true);
  const [autoPullOnOpen, setAutoPullOnOpen] = useState(
    cloudConfig?.autoPullOnOpen ?? true
  );
  const [showKey, setShowKey] = useState(false);
  const [localCloudError, setLocalCloudError] = useState<string | null>(null);
  const [connectionStatusText, setConnectionStatusText] = useState<
    string | null
  >(null);
  const [restoreMode, setRestoreMode] = useState<"replace" | "merge">("replace");

  if (!open) return null;

  const meta = PROVIDER_META[provider];

  const handleDownloadJson = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `dormboard-backup-${dateStamp}.json`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const runImport = (text: string) => {
    setError(null);
    try {
      onImport(text, importMode);
      setPasteJson("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid JSON backup file. Please verify the format."
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    runImport(text);
    e.target.value = "";
  };

  const buildDraftConfig = (): CloudSyncConfig => ({
    provider,
    endpointUrl: endpointUrl.trim(),
    apiKey: apiKey.trim(),
    resourceId:
      provider === "custom"
        ? "custom"
        : resourceId.trim() ||
          (provider === "upstash" ? "dormboard:backup" : "default"),
    customHeaderName:
      provider === "custom" ? resourceId.trim() || "Authorization" : undefined,
    autoSync,
    autoPullOnOpen,
    lastSyncedAt: cloudConfig?.lastSyncedAt,
  });

  const handleCheckConnection = async () => {
    setLocalCloudError(null);
    setConnectionStatusText(null);
    const draft = buildDraftConfig();
    try {
      const result = await onCheckCloudConnection(draft);
      setConnectionStatusText(result.message);
    } catch (err) {
      setLocalCloudError(
        err instanceof Error ? err.message : "Connection check failed."
      );
    }
  };

  const handleSaveAndPush = async () => {
    setLocalCloudError(null);
    setConnectionStatusText(null);
    const draft = buildDraftConfig();
    onSaveCloudConfig(draft);
    try {
      await onPushToCloud(draft);
      setConnectionStatusText(
        "Connected & backed up! Future edits will sync automatically."
      );
    } catch (err) {
      setLocalCloudError(
        err instanceof Error ? err.message : "Failed to save to cloud API."
      );
    }
  };

  const handleSaveAndRestore = async () => {
    setLocalCloudError(null);
    setConnectionStatusText(null);
    const draft = buildDraftConfig();
    onSaveCloudConfig(draft);
    try {
      await onRestoreFromCloud(draft, restoreMode);
      onClose();
    } catch (err) {
      setLocalCloudError(
        err instanceof Error ? err.message : "Failed to restore from cloud API."
      );
    }
  };

  const combinedCloudError = localCloudError || cloudError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-0 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Backup, Import, Export, and Cloud Storage API"
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-slate-200 bg-[#FAF7F2] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Backup &amp; Storage Sync
            </h2>
            <p className="text-[11px] text-slate-500">
              Browser storage: {storageStats.formatted} ({storageStats.percentOfQuota}% of quota)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-white p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("json")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition ${
                activeTab === "json"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              JSON File Backup
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cloud")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition ${
                activeTab === "cloud"
                  ? "bg-teal-700 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              Cloud Storage API
              {cloudConfig && (
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>
        </div>

        {activeTab === "json" ? (
          <div className="p-5 space-y-5">
            <PrivacyBadge />

            {/* Export Section */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                Export JSON Backup
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Download all {state.boards.length} board(s) and{" "}
                {state.notes.length} note(s) (including archive/trash; API keys
                are never exported).
              </p>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 active:scale-[0.99] transition"
              >
                <Download className="h-4 w-4" />
                Download JSON Backup
              </button>
            </div>

            {/* Import Section */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Import JSON Backup
                </h3>
                <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF7F2] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setImportMode("replace")}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      importMode === "replace"
                        ? "bg-white text-teal-800 shadow-2xs"
                        : "text-slate-600"
                    }`}
                  >
                    Restore All
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("merge")}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      importMode === "merge"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600"
                    }`}
                  >
                    Merge
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-[#FAF7F2]/60 py-3 text-xs font-semibold text-slate-700 hover:border-teal-600 hover:bg-teal-50/40 transition"
              >
                <Upload className="h-4 w-4 text-teal-700" />
                Choose .json Backup File
              </button>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Or paste backup JSON directly:
                </label>
                <textarea
                  rows={3}
                  value={pasteJson}
                  onChange={(e) => setPasteJson(e.target.value)}
                  placeholder='{"version": 1, "boards": [...], "notes": [...]}'
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/50 p-2.5 font-mono text-[11px] text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                {pasteJson.trim() && (
                  <button
                    type="button"
                    onClick={() => runImport(pasteJson)}
                    className="mt-2 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Validate &amp; {importMode === "merge" ? "Merge" : "Restore"}
                  </button>
                )}
              </div>
            </div>

            {/* Clear All / Start Fresh */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-amber-950">
                  Clear All Data
                </h3>
                <p className="text-[11px] text-amber-900/80">
                  Remove all boards and notes to start with a clean empty board
                  (you can Undo right after).
                </p>
              </div>
              {confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="shrink-0 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Clear
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to Empty
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Bring-Your-Own-Storage Cloud API Sync Tab */
          <div className="p-5 space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-950">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
              <div className="leading-relaxed">
                <p className="font-bold">
                  Browser-Only Key Storage (Zero GitHub Cache)
                </p>
                <p className="mt-0.5 text-[11px] text-teal-900">
                  Your API URL &amp; key are saved strictly inside this
                  browser&apos;s <code className="font-mono">localStorage</code>{" "}
                  and sent directly to your storage provider. If you clear your
                  browser, enter the same storage with the same (or a new valid)
                  API key to restore all boards &amp; notes.
                </p>
              </div>
            </div>

            {combinedCloudError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{combinedCloudError}</span>
              </div>
            )}

            {connectionStatusText && !combinedCloudError && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                <span className="font-medium">{connectionStatusText}</span>
              </div>
            )}

            {/* Provider Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Free Storage API Provider
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(Object.keys(PROVIDER_META) as CloudProviderId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setProvider(id);
                      setLocalCloudError(null);
                      setConnectionStatusText(null);
                      if (id === "upstash") {
                        setResourceId("dormboard:backup");
                      } else if (id === "supabase") {
                        setResourceId("dorm-304");
                      } else if (id === "custom") {
                        setResourceId("Authorization");
                      } else {
                        setResourceId("");
                      }
                    }}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                      provider === id
                        ? "border-teal-700 bg-teal-50 text-teal-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {PROVIDER_META[id].label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-600">{meta.freeNote}</p>
            </div>

            {/* Step-by-step Setup Guide */}
            <details className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
              <summary className="flex cursor-pointer items-center gap-2 font-semibold text-slate-900 select-none">
                <HelpCircle className="h-4 w-4 text-teal-700 shrink-0" />
                How to get your {meta.label} API, connect, &amp; auto-backup
              </summary>
              <ol className="mt-2.5 list-decimal pl-5 space-y-1.5 text-[11px] leading-relaxed text-slate-700">
                {meta.setupSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </details>

            {/* Connection Form */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              {meta.endpointLabel && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {meta.endpointLabel}
                  </label>
                  <input
                    type="url"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    placeholder={meta.endpointPlaceholder}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {meta.resourceLabel}
                </label>
                <input
                  type="text"
                  value={resourceId}
                  onChange={(e) => setResourceId(e.target.value)}
                  placeholder={meta.resourcePlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {meta.keyLabel}
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type={showKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={meta.keyPlaceholder}
                    className="w-full rounded-xl border border-slate-200 bg-[#FAF7F2]/50 py-2 pl-8 pr-9 font-mono text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showKey ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {provider === "supabase" && (
                <details className="rounded-xl border border-slate-200 bg-[#FAF7F2] p-2.5 text-[11px] text-slate-700">
                  <summary className="cursor-pointer font-semibold text-slate-900">
                    One-time Supabase SQL table setup
                  </summary>
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 p-2 font-mono text-[10px] text-slate-100">
                    {SUPABASE_SQL}
                  </pre>
                </details>
              )}

              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF7F2]/60 px-3 py-2 cursor-pointer">
                <span className="text-xs font-medium text-slate-800">
                  Auto-sync to this API after edits (POST)
                </span>
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoSync(checked);
                    if (cloudConfig) {
                      onSaveCloudConfig({ ...buildDraftConfig(), autoSync: checked });
                    }
                  }}
                  className="h-4 w-4 accent-teal-700"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAF7F2]/60 px-3 py-2 cursor-pointer">
                <span className="text-xs font-medium text-slate-800">
                  Auto-pull latest notes on page open / focus (GET)
                </span>
                <input
                  type="checkbox"
                  checked={autoPullOnOpen}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoPullOnOpen(checked);
                    if (cloudConfig) {
                      onSaveCloudConfig({
                        ...buildDraftConfig(),
                        autoPullOnOpen: checked,
                      });
                    }
                  }}
                  className="h-4 w-4 accent-teal-700"
                />
              </label>

              {/* Restore mode */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="font-medium text-slate-600">
                  Restore mode:
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF7F2] p-0.5">
                  <button
                    type="button"
                    onClick={() => setRestoreMode("replace")}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      restoreMode === "replace"
                        ? "bg-white text-teal-800 shadow-2xs"
                        : "text-slate-600"
                    }`}
                  >
                    Restore All
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestoreMode("merge")}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      restoreMode === "merge"
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600"
                    }`}
                  >
                    Merge
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  disabled={cloudSyncing}
                  onClick={handleCheckConnection}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#FAF7F2] px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 active:scale-[0.99] transition"
                >
                  <PlugZap className="h-3.5 w-3.5 text-teal-700" />
                  {cloudSyncing ? "Checking..." : "Check Connection"}
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={cloudSyncing}
                    onClick={handleSaveAndPush}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 active:scale-[0.99] transition"
                  >
                    <CloudUpload className="h-4 w-4" />
                    {cloudSyncing ? "Syncing..." : "Save Key & Push Notes"}
                  </button>
                  <button
                    type="button"
                    disabled={cloudSyncing}
                    onClick={handleSaveAndRestore}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50 active:scale-[0.99] transition"
                  >
                    <CloudDownload className="h-4 w-4" />
                    {cloudSyncing ? "Restoring..." : "Restore from API"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                <span>
                  {cloudConfig?.lastSyncedAt
                    ? `Last synced ${new Date(
                        cloudConfig.lastSyncedAt
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : "Not synced yet"}
                </span>
                {cloudConfig && (
                  <button
                    type="button"
                    onClick={() => {
                      onDisconnectCloud();
                      setApiKey("");
                      setEndpointUrl("");
                      setAutoSync(false);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:underline"
                  >
                    <Unlink className="h-3 w-3" />
                    Forget Local Key
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
