import { MagnifyingGlass } from "@/components/icons";

interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-primary-600">
        <MagnifyingGlass size={26} weight="bold" />
      </div>
      <h3 className="mt-4 font-display text-lg font-bold text-primary-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">{description}</p>
    </div>
  );
}