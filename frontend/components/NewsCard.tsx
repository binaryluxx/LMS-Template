import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarBlank } from "@/components/icons";
import { formatDateShort } from "@/lib/format";
import type { News } from "@/lib/types";

export function NewsCard({ news }: { news: News }) {
  return (
    <article className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Link href={`/berita/${news.slug}`} className="img-zoom relative block aspect-[5/3]">
        <Image
          src={news.imageUrl}
          alt={news.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="tag-pill">{news.category}</span>
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <CalendarBlank size={14} weight="fill" />
            {formatDateShort(news.createdAt)}
          </span>
        </div>
        <h3 className="font-display text-lg font-bold leading-snug text-primary-900">
          <Link href={`/berita/${news.slug}`} className="transition-colors duration-200 hover:text-primary-600">
            {news.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{news.excerpt}</p>
        <Link
          href={`/berita/${news.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-primary-600 transition-all duration-200 hover:gap-2.5 hover:text-primary-400"
        >
          Baca selengkapnya <ArrowRight size={16} weight="bold" />
        </Link>
      </div>
    </article>
  );
}