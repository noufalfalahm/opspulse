export const DashboardSkeleton = () => (
  <div aria-busy="true" aria-label="Memuat data operasional" className="space-y-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((slot) => (
        <div key={slot} className="surface-card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-24 animate-pulse rounded bg-[var(--bg-elevated)]" />
            <div className="h-7 w-7 animate-pulse rounded-[6px] bg-[var(--bg-elevated)]" />
          </div>
          <div className="h-7 w-20 animate-pulse rounded bg-[var(--bg-elevated)]" />
          <div className="h-3 w-32 animate-pulse rounded bg-[var(--bg-elevated)]" />
        </div>
      ))}
    </div>

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="surface-card h-[310px] animate-pulse p-5 lg:col-span-8">
        <div className="h-4 w-40 rounded bg-[var(--bg-elevated)]" />
      </div>
      <div className="surface-card h-[310px] animate-pulse p-5 lg:col-span-4">
        <div className="h-4 w-36 rounded bg-[var(--bg-elevated)]" />
      </div>
    </div>

    <div className="surface-card space-y-3 p-5">
      <div className="h-9 w-full animate-pulse rounded-[6px] bg-[var(--bg-elevated)]" />
      {[0, 1, 2, 3, 4].map((row) => (
        <div
          key={row}
          className="h-11 w-full animate-pulse rounded-[6px] bg-[var(--bg-elevated)]"
        />
      ))}
    </div>
  </div>
);
