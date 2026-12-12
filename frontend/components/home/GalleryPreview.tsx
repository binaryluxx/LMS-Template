import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Images } from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import type { GalleryItem } from "@/lib/types";

export function GalleryPreview({ galleries }: { galleries: GalleryItem[] }) {
  if (galleries.length === 0) return null;
  return (
    <section id="galeri" className="section-padding">
      <div className="container">
        <Reveal>
          <div className="section-head">
            <h2 className="section-title">Galeri Kegiatan</h2>
            <p className="section-subtitle">
              Dokumentasi momen berkesan dari berbagai kegiatan institusi.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:grid-rows-2 lg:[grid-auto-rows:220px]">
          {galleries.map((gallery, i) => (
            <Reveal
              key={gallery.id}
              delay={(i % 6) * 0.05}
              className={i === 0 ? "col-span-2 row-span-2" : ""}
            >
              <Link
                href={`/galeri/${gallery.slug}`}
                className="group relative block h-full min-h-[10rem] overflow-hidden rounded-xl lg:h-full"
              >
                <Image
                  src={gallery.imageUrl}
                  alt={gallery.title}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-900/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <span className="absolute bottom-3 left-4 flex items-center gap-2 text-sm font-medium text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <Images size={17} weight="fill" />
                  {gallery.title}
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-10 text-center">
            <Link href="/galeri" className="btn btn--ghost">
              Jelajahi Galeri <ArrowRight size={16} weight="bold" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}