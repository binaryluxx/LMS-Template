import Image from "next/image";
import Link from "next/link";
import { CalendarBlank, Images } from "@/components/icons";
import { formatDateShort } from "@/lib/format";
import type { GalleryItem } from "@/lib/types";

export function GalleryCard({ gallery }: { gallery: GalleryItem }) {
  return (
    <article className="card-lift break-inside-avoid overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Link href={`/galeri/${gallery.slug}`} className="img-zoom group relative block aspect-[4/3]">
        <Image
          src={gallery.imageUrl}
          alt={gallery.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-primary-900/80 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="flex items-center gap-2 text-sm font-medium text-white">
            <Images size={18} weight="fill" />
            Lihat dokumentasi
          </span>
        </div>
      </Link>
      <div className="p-5">
        <h3 className="font-display text-base font-bold leading-snug text-primary-900">
          <Link href={`/galeri/${gallery.slug}`} className="transition-colors duration-200 hover:text-primary-600">
            {gallery.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
          <CalendarBlank size={14} weight="fill" />
          {formatDateShort(gallery.eventDate)}
        </p>
      </div>
    </article>
  );
}