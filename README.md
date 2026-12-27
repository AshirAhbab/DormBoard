# DormBoard 📌

A warm, tactile, **local-first sticky-note todo and Kanban board** built with **Next.js (App Router), TypeScript, Tailwind CSS, and `@dnd-kit`**. Designed for **100% client-side persistence** with zero backend or database, packaged as an **offline-capable PWA**, and configured for static export (`out/`) to **GitHub Pages**.

---

## Key Features

### 1. Corkboard Aesthetic & Responsive UX
- **Warm Corkboard Canvas**: Textured corkboard background with subtle paper shadows, curled sticky-note corners, and **6 pastel note themes** (Butter Yellow, Sage Mint, Warm Coral, Soft Lavender, Sky Blue, Warm Peach) with WCAG AA-compliant slate typography.
- **Tactile Sticky Note Cards**: Choose between **Pushpin**, **Masking Tape**, or **Paperclip** accents, plus 6-dot drag handles, emoji + title, star/pin-to-top, inline interactive checklists (swipe left-to-right on any item below the first—or press `Tab`—to nest it as a **sub-checklist** while adding or directly on the card), due-date badges (with overdue highlights), optional roommate/assignee labels, `#tags`, quick color swap, and a `"Move to..."` column menu.
- **Desktop (`> 1024px`)**: Left sidebar (board switcher with note counts, `#tag` filters, Archive & Trash, privacy badge, localStorage usage meter, and Export/Import Backup), top toolbar (`Ctrl/Cmd+K` search, filter chips, Columns vs. Corkboard Grid view switcher, `Undo`, `Import / Export`, `+ New Note`), and bottom-right zoom controls (`75%–125%`).
- **Tablet (`640–1024px`)**: Compact top toolbar with zoom, undo, export, and filter toggles; multi-column Kanban board (`To Do`, `In Progress`, `Review`); and a collapsible right-hand **Color & Tag Filter** drawer.
- **Mobile (`< 640px`)**: Single-column stacked sticky notes, board switcher dropdown, expandable search, horizontal scrollable filter pills, floating `Saved locally to browser` status pill with quick `Export`, and a 5-slot bottom navigation bar with a centered `+ Add Note` FAB (`100dvh` + safe-area insets).

### 2. Local-First Persistence, Safety & Portability
- **Versioned `localStorage` (`dormboard:v1`)**: Hydration-safe reads (with skeleton loading state to prevent SSR mismatches), debounced writes, unload flush, cross-tab `storage` sync, `v0 → v1` schema migration, and storage quota warning banners.
- **Full CRUD & Recovery**: Create/rename/delete boards and columns; full note editing; inline checklist toggling; Archive & Trash modal with restore/empty trash; 25-step Undo history with an undo toast on delete.
- **JSON Backup, Cloud Storage API (BYOS) & Roommate Snapshot Sharing**:
  - **Import / Export JSON**: Download full backups or import JSON with schema validation and **Restore All vs. Merge** modes, plus **Reset to Empty**.
  - **Connect Your Own Storage API (Browser-Only)**: Each user can optionally connect their own free **Upstash Redis (REST)**, **Supabase REST**, **JSONBin.io**, or **Custom REST API** inside **Backup & Storage Sync → Cloud Storage API**. API credentials are stored **only inside the user's browser `localStorage` (`dormboard:cloud:v1`)**—never in GitHub or JSON exports. Includes **Check Connection**, **Auto-Sync after edits** (with tab-close `keepalive` flush), and **Restore from API** after clearing the browser (works with either the same key or another valid key for the same storage).
  - **URL-Hash Snapshots (`#board=...`)**: Share read-only board snapshots with roommates using `lz-string` compression, URL length warnings, and an explicit **Read-Only Shared Preview** banner with *"Save Copy to My Boards"* (never overwriting local data).
- **Command Palette & Shortcuts**:
  - `Cmd/Ctrl + K`: Open Command Palette
  - `N`: New sticky note
  - `/`: Focus search
  - `Ctrl/Cmd + Z`: Undo
  - `Esc`: Close modals/drawers
- **Built-in Privacy Notice**: Reminds users that data stays exclusively in the current browser/device and should not store passwords, door PINs, or sensitive IDs.

### 3. Accessible Drag-and-Drop & PWA
- **`@dnd-kit` Drag-and-Drop**: Pointer, keyboard (`sortableKeyboardCoordinates`), and touch scroll-safe (`delay: 220ms`, `tolerance: 6px`) drag-and-drop across columns and grids, paired with a `"Move to..."` menu fallback on every note.
- **Offline PWA Support**: Includes `public/manifest.webmanifest`, `public/sw.js` (network-first navigation, stale-while-revalidate static assets, `basePath`-safe scope), and app icons (`180x180`, `192x192`, `512x512`) so roommates can install DormBoard to their phone/tablet home screen.

---

## Project Structure

```text
├── .github/workflows/deploy.yml   # GitHub Actions workflow to build out/ & deploy to GitHub Pages
├── public/
│   ├── .nojekyll                  # Prevents Jekyll from ignoring _next/ on GitHub Pages
│   ├── manifest.webmanifest       # Relative-path PWA manifest
│   ├── sw.js                      # Offline-capable service worker
│   └── icons/                     # PWA & Apple Touch PNG icons
├── src/
│   ├── app/                       # Next.js App Router entry, metadata, & corkboard CSS tokens
│   ├── components/
│   │   ├── board/                 # BoardCanvas, BoardColumn, StickyNoteCard, DragOverlayCard
│   │   ├── layout/                # DesktopSidebar, TopToolbar, MobileHeader, MobileBottomNav, FilterDrawer
│   │   ├── modals/                # NoteEditor, BoardManager, ImportExport, ShareSnapshot, ArchiveTrash, CommandPalette
│   │   ├── ui/                    # SkeletonBoard, ToastBanner, PrivacyBadge, PwaRegister
│   │   └── DormBoardApp.tsx       # Root client coordinator
│   ├── hooks/                     # useDormBoard, useKeyboardShortcuts, useMediaQuery
│   ├── lib/                       # storage.ts, migrations.ts, share.ts, seed.ts, utils.ts, __tests__/
│   └── types/                     # dormboard.ts (versioned v1 schema)
├── next.config.ts                 # output: 'export', images: { unoptimized: true }, env basePath
└── package.json
```

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run local dev server (http://localhost:3000)
npm run dev

# Run unit tests (migrations, import merge, #board snapshot roundtrip, quota stats)
npm test

# Typecheck & lint
npm run typecheck
npm run lint

# Build static export to out/
npm run build

# Build for a GitHub Pages project subpath (e.g. /DormBoard)
NEXT_PUBLIC_BASE_PATH=/DormBoard npm run build
```

---

## How to Connect Your Own Free Cloud Storage API (Upstash Redis Recommended)

Every user brings their own storage API key so notes stay completely private in their own storage and credentials remain strictly inside their browser's `localStorage` (`dormboard:cloud:v1`):

1. **Get a Free API Key (Upstash Redis — 250 MB & 500,000 requests/month free, no card required)**:
   - Sign up at [console.upstash.com](https://console.upstash.com) and click **Create Database**.
   - On your database dashboard, scroll to **REST API** and copy your `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
   - *(Alternatively, DormBoard also supports **Supabase REST**, **JSONBin.io**, or any **Custom REST API** inside the same tab.)*
2. **Connect & Verify in DormBoard**:
   - Click **Connect Storage API** in the sidebar (or **Backup → Cloud Storage API**).
   - Select **Upstash Redis**, paste your REST URL, Storage Key Name (default `dormboard:backup`), and REST Token.
   - Click **Check Connection** to confirm your credentials work without overwriting remote data.
3. **Turn On Auto-Backup & Push**:
   - Keep **Auto-sync to this API after edits** checked (enabled by default).
   - Click **Save Key & Push Notes** once to upload your current workspace. All future notes, checklists, and edits sync automatically.
4. **Restore After Clearing Your Browser (or on a New Device)**:
   - Open **Backup → Cloud Storage API**, select your provider, and enter the same storage URL/Key Name with **either the same API token or a newly rotated/valid token** for that storage.
   - Click **Check Connection** (optional) and **Restore from API** to bring back all boards and notes.

---

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and `public/.nojekyll` for automated GitHub Pages deployment:

1. Push your code to the `main` branch on GitHub.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. The **Deploy DormBoard to GitHub Pages** workflow will automatically test, lint, typecheck, build `out/` with `NEXT_PUBLIC_BASE_PATH=/<repo-name>`, and publish your public URL (`https://<your-username>.github.io/<repo-name>/`).
