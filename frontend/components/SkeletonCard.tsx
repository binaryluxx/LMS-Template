interface SkeletonCardProps {
  aspect?: string;
}

export function SkeletonCard({ aspect = "aspect-[16/10]" }: SkeletonCardProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className={`${aspect} animate-pulse bg-slate-100`} />
      <div className="space-y-3 p-6">
        <div className="h-3 w-20 rounded-full bg-slate-100 animate-pulse" />
        <div className="h-5 w-3/4 rounded-md bg-slate-100 animate-pulse" />
        <div className="h-3 w-full rounded-md bg-slate-100 animate-pulse" />
        <div className="h-3 w-2/3 rounded-md bg-slate-100 animate-pulse" />
      </div>
    </div>
  );
}