"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight, MagnifyingGlass, WarningCircle } from "@/components/icons";
import { listAchievements, listGalleries, listNews } from "@/lib/api";
import type { Achievement, CursorPage, GalleryItem, News } from "@/lib/types";
import { NewsCard } from "@/components/NewsCard";
import { AchievementCard } from "@/components/AchievementCard";
import { GalleryCard } from "@/components/GalleryCard";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/SkeletonCard";

type Module = "berita" | "prestasi" | "galeri";
type Item = News | Achievement | GalleryItem;

interface FilterDef {
  label: string;
  value: string;
}

interface FeedShellProps {
  module: Module;
  initial: CursorPage<Item>;
  filters: FilterDef[];
  searchPlaceholder: string;
  emptyTitle: string;
  emptyDesc: string;
  gridClassName: string;
  skeletonAspect?: string;
  resultWord: string;
}

export function FeedShell({
  module,
  initial,
  filters,
  searchPlaceholder,
  emptyTitle,
  emptyDesc,
  gridClassName,
  skeletonAspect = "aspect-[16/10]",
  resultWord,
}: FeedShellProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [data, setData] = useState<CursorPage<Item>>(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const latestSearch = useRef("");

  const run = useCallback(
    async ({ search: q, filter: f, cursor }: { search: string; filter: string; cursor?: string }) => {
      const id = ++requestId.current;
      setLoading(true);
      setError(false);
      try {
        const params = { search: q, cursor, limit: 6 };
        const res =
          module === "berita"
            ? await listNews({ ...params, category: f || undefined })
            : module === "prestasi"
              ? await listAchievements({ ...params, level: f || undefined })
              : await listGalleries({ ...params, year: f || undefined });
        if (id !== requestId.current) return;
        setData(res);
        setLoading(false);
      } catch {
        if (id !== requestId.current) return;
        setLoading(false);
        setError(true);
      }
    },
    [module],
  );

  useEffect(() => {
    const handle = setTimeout(() => {
      run({ search, filter });
    }, 300);
    return () => clearTimeout(handle);
  }, [search, filter, run]);

  const goToCursor = (cursor: string | null) => {
    if (!cursor) return;
    run({ search: latestSearch.current || search, filter, cursor });
  };

  const showEmpty = !loading && !error && data.items.length === 0;
  const showSkeleton = loading && data.items.length === 0;

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <MagnifyingGlass
            size={18}
            weight="bold"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              latestSearch.current = e.target.value;
              setSearch(e.target.value);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full rounded-lg border-[1.5px] border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter">
          <button
            type="button"
            onClick={() => setFilter("")}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${
              filter === ""
                ? "bg-primary-900 text-white shadow-md"
                : "border-[1.5px] border-slate-300 bg-white text-slate-600 hover:border-primary-400 hover:text-primary-700"
            }`}
          >
            Semua
          </button>
          {filters.map((def) => (
            <button
              key={def.value}
              type="button"
              onClick={() => setFilter(def.value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${
                filter === def.value
                  ? "bg-primary-900 text-white shadow-md"
                  : "border-[1.5px] border-slate-300 bg-white text-slate-600 hover:border-primary-400 hover:text-primary-700"
              }`}
            >
              {def.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-6 text-xs font-medium text-slate-400" aria-live="polite">
        Menampilkan {data.total} {resultWord}
      </p>

      {error && (
        <div className="mb-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-6 py-5 sm:flex-row">
          <div className="flex items-center gap-3 text-sm text-red-700">
            <WarningCircle size={22} weight="fill" className="shrink-0" />
            Terjadi kendala saat memuat data. Silakan coba lagi.
          </div>
          <button
            type="button"
            onClick={() => run({ search, filter })}
            className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
          >
            Coba lagi
          </button>
        </div>
      )}

      {showEmpty && <EmptyState title={emptyTitle} description={emptyDesc} />}

      {showSkeleton && (
        <div className={gridClassName}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} aspect={skeletonAspect} />
          ))}
        </div>
      )}

      {!showEmpty && !showSkeleton && (
        <div className={gridClassName}>
          {data.items.map((item) => {
            if (module === "berita") {
              return <NewsCard key={item.id} news={item as News} />;
            }
            if (module === "prestasi") {
              return <AchievementCard key={item.id} achievement={item as Achievement} />;
            }
            return <GalleryCard key={item.id} gallery={item as GalleryItem} />;
          })}
        </div>
      )}

      <div className="mt-10 flex items-center justify-center gap-4">
        <button
          type="button"
          disabled={!data.prevCursor}
          onClick={() => goToCursor(data.prevCursor)}
          className="flex items-center gap-2 rounded-lg border-[1.5px] border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-primary-900 transition-all duration-200 hover:border-primary-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CaretLeft size={16} weight="bold" />
          Sebelumnya
        </button>
        <button
          type="button"
          disabled={!data.nextCursor}
          onClick={() => goToCursor(data.nextCursor)}
          className="flex items-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Selanjutnya
          <CaretRight size={16} weight="bold" />
        </button>
      </div>
    </div>
  );
}