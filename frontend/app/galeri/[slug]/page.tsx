import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarBlank, Images } from "@/components/icons";
import { getGalleryDetail, getRecentGalleries, listGalleries } from "@/lib/api";
import { formatDate, getYear, mediaImages } from "@/lib/format";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { GalleryCard } from "@/components/GalleryCard";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Reveal } from "@/components/Reveal";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const page = await listGalleries({ limit: 100 });
  return page.items.map((gallery) => ({ slug: gallery.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const gallery = await getGalleryDetail(slug);
  if (!gallery) {
    return { title: "Galeri Tidak Ditemukan" };
  }
  return {
    title: gallery.title,
    description: gallery.description,
    openGraph: {
      title: gallery.title,
      description: gallery.description,
      type: "article",
      images: [{ url: gallery.imageUrl }],
    },
  };
}

export default async function GaleriDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [gallery, others] = await Promise.all([getGalleryDetail(slug), getRecentGalleries(6)]);

  if (!gallery) notFound();

  const related = others.filter((item) => item.id !== gallery.id).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: gallery.title,
    description: gallery.description,
    image: [gallery.imageUrl],
    datePublished: gallery.eventDate,
    inLanguage: "id",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DetailHeader
        crumb="Galeri"
        backHref="/galeri"
        backLabel="Kembali ke galeri"
        title={gallery.title}
        meta={
          <span className="inline-flex items-center gap-2 text-sm text-white/80">
            <CalendarBlank size={16} weight="fill" className="text-lime-400" />
            {formatDate(gallery.eventDate)}
          </span>
        }
      />

      <article className="section-padding">
        <div className="container">
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <MediaCarousel
                  images={mediaImages(gallery.images, gallery.imageUrl)}
                  alt={gallery.title}
                  aspectClassName="aspect-[16/10]"
                />
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-sm text-slate-500">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-primary-600">
                    <Images size={20} weight="fill" />
                  </span>
                  Dokumentasi kegiatan tahun {getYear(gallery.eventDate)}
                </div>
                <Link
                  href="/galeri"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 transition-all duration-200 hover:gap-3"
                >
                  <ArrowLeft size={16} weight="bold" />
                  Galeri lainnya
                </Link>
              </div>
              <div className="article-prose mt-6">
                {gallery.description.split("\n\n").map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="pb-24">
          <div className="container">
            <Reveal>
              <h2 className="mb-8 font-display text-2xl font-bold text-primary-900">
                Dokumentasi Lainnya
              </h2>
            </Reveal>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item, i) => (
                <Reveal key={item.id} delay={i * 0.06}>
                  <GalleryCard gallery={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="pb-24 text-center">
        <Link href="/galeri" className="btn btn--primary">
          Jelajahi Semua Galeri <ArrowRight size={16} weight="bold" />
        </Link>
      </section>
    </>
  );
}