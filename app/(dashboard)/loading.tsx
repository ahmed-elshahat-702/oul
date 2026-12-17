export default function DashboardLoading() {
  return (
    <div className="anim-fade space-y-6" aria-hidden="true">
      <div className="space-y-3">
        <div className="shimmer h-3 w-28 rounded-full bg-muted" />
        <div className="shimmer h-8 w-56 rounded-lg bg-muted" />
        <div className="shimmer h-3 w-72 max-w-full rounded-full bg-muted" />
      </div>

      <div className="oul-panel p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="shimmer h-10 w-10 rounded-xl bg-muted" />
          <div className="space-y-2">
            <div className="shimmer h-3 w-36 rounded-full bg-muted" />
            <div className="shimmer h-3 w-52 rounded-full bg-muted" />
          </div>
        </div>
        <div className="shimmer mt-5 h-10 w-full rounded-xl bg-muted" />
        <div className="mt-3 flex gap-2">
          <div className="shimmer h-8 w-24 rounded-lg bg-muted" />
          <div className="shimmer h-8 w-24 rounded-lg bg-muted" />
          <div className="shimmer h-8 w-24 rounded-lg bg-muted" />
        </div>
      </div>

      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="shimmer h-9 w-24 rounded-lg bg-muted"
            style={{ opacity: 1 - index * 0.12 }}
          />
        ))}
      </div>

      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-border/60 bg-card/60 p-5"
          >
            <div className="flex items-center gap-2">
              <div className="shimmer h-7 w-7 rounded-lg bg-muted" />
              <div className="shimmer h-3 w-28 rounded-full bg-muted" />
            </div>
            <div className="mt-4 space-y-2">
              <div className="shimmer h-3 w-full rounded-full bg-muted" />
              <div className="shimmer h-3 w-4/5 rounded-full bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
