// Skeleton shown while the dashboard loads (same shape as the real page).
export default function Loading() {
  return (
    <div className="animate-pulse" role="status" aria-label="Loading">
      <div className="mb-2 h-4 w-20 rounded bg-slate-200" />
      <div className="mb-2 h-8 w-48 rounded bg-slate-200" />
      <div className="mb-8 h-4 w-72 rounded bg-slate-200/70" />
      <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[104px] bg-white" />
        ))}
      </div>
      <div className="mb-4 h-11 w-full max-w-md rounded-lg bg-slate-200/70" />
      <div className="h-80 rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}
