export function WorkspaceContentSkeleton() {
  return (
    <div className="max-w-7xl mx-auto py-4 space-y-5 animate-pulse">
      <div className="h-28 rounded-[28px] bg-white/75 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-white/75 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div className="h-56 rounded-[28px] bg-white/75 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800" />
        <div className="h-56 rounded-[28px] bg-white/75 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800" />
      </div>
    </div>
  );
}

export function WorkspaceShellSkeleton() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#090D16]">
      <aside className="hidden md:flex w-18 xl:w-64 flex-col bg-gradient-to-b from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] p-4 space-y-4">
        <div className="h-12 rounded-xl bg-white/15 animate-pulse" />
        <div className="space-y-2 pt-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-white/10 animate-pulse" />
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="h-20 border-b border-slate-200/60 px-6 flex items-center justify-between">
          <div className="h-6 w-36 rounded-lg bg-slate-200/70 animate-pulse" />
          <div className="h-9 w-32 rounded-full bg-slate-200/70 animate-pulse" />
        </div>
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pt-2">
          <WorkspaceContentSkeleton />
        </main>
      </div>
    </div>
  );
}
