import React from "react";

export function SkeletonBoard() {
  return (
    <div
      className="flex h-[100dvh] w-full overflow-hidden bg-[#FAF7F2]"
      aria-busy="true"
      aria-label="Loading DormBoard"
    >
      {/* Desktop Sidebar Skeleton */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200/80 bg-[#FAF7F2] p-4 gap-6">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-slate-200/80 animate-pulse" />
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-28 rounded bg-slate-200/80 animate-pulse" />
            <div className="h-3 w-20 rounded bg-slate-200/60 animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-9 w-full rounded-xl bg-slate-200/70 animate-pulse"
            />
          ))}
        </div>
        <div className="mt-auto h-20 w-full rounded-2xl bg-slate-200/60 animate-pulse" />
      </aside>

      {/* Main Content Skeleton */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="h-16 border-b border-slate-200/80 bg-white/90 px-4 flex items-center justify-between gap-3">
          <div className="h-9 w-64 max-w-[55%] rounded-xl bg-slate-200/80 animate-pulse" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 rounded-xl bg-teal-600/20 animate-pulse" />
            <div className="hidden sm:block h-9 w-28 rounded-xl bg-slate-200/70 animate-pulse" />
          </div>
        </header>
        <main className="flex-1 corkboard-surface p-4 sm:p-6 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-6xl">
            {[1, 2, 3].map((col) => (
              <div
                key={col}
                className="rounded-2xl bg-[#FAF7F2]/85 p-3 space-y-3 border border-amber-900/10"
              >
                <div className="h-5 w-28 rounded bg-slate-300/70 animate-pulse" />
                <div className="h-36 rounded-xl bg-amber-100/90 animate-pulse" />
                <div className="h-32 rounded-xl bg-emerald-100/90 animate-pulse" />
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
