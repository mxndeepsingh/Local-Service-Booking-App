export function StatGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 animate-pulse"
        >
          <div className="h-3 w-24 bg-slate-200 rounded" />
          <div className="h-8 w-20 bg-slate-200 rounded mt-3" />
          <div className="h-3 w-32 bg-slate-100 rounded mt-2" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 animate-pulse">
      <div className="h-5 w-44 bg-slate-200 rounded mb-4" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full bg-slate-100 rounded-xl" />
      ))}
    </div>
  );
}
