import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarBlank, FolderOpen, ArrowRight } from "@/components/icons";
import { getNewsDetail, getRelatedNews, listNews } from "@/lib/api";
import { formatDate, mediaImages } from "@/lib/format";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { MediaCarousel } from "@/components/MediaCarousel";
import { NewsCard } from "@/components/NewsCard";
import { Reveal } from "@/components/Reveal";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const page = await listNews({ limit: 100 });
  return page.items.map((news) => ({ slug: news.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const news = await getNewsDetail(slug);
  if (!news) {
    return { title: "Berita Tidak Ditemukan" };
  }
  return {
    title: news.metaTitle,
    description: news.metaDesc,
    openGraph: {
      title: news.metaTitle,
      description: news.metaDesc,
      type: "article",
      publishedTime: news.createdAt,
      modifiedTime: news.updatedAt,
      section: news.category,
      images: [{ url: news.imageUrl }],
    },
  };
}

export default async function BeritaDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const news = await getNewsDetail(slug);

  if (!news) notFound();

  const related = await getRelatedNews(news, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: news.title,
    description: news.excerpt,
    image: [news.imageUrl],
    datePublished: news.createdAt,
    dateModified: news.updatedAt,
    articleSection: news.category,
    inLanguage: "id",
    publisher: {
      "@type": "Organization",
      name: "LMS",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DetailHeader
        crumb="Berita"
        backHref="/berita"
        backLabel="Kembali ke daftar berita"
        title={news.title}
        meta={
          <>
            <span className="inline-flex items-center gap-2 text-sm text-white/80">
              <FolderOpen size={16} weight="fill" className="text-lime-400" />
              {news.category}
            </span>
            <span className="inline-flex items-center gap-2 text-sm text-white/80">
              <CalendarBlank size={16} weight="fill" className="text-lime-400" />
              {formatDate(news.createdAt)}
            </span>
          </>
        }
      />

      <article className="section-padding">
        <div className="container">
          <Reveal>
            <div className="mb-10 overflow-hidden rounded-2xl border border-slate-200">
              <MediaCarousel images={mediaImages(news.images, news.imageUrl)} alt={news.title} />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="mx-auto max-w-3xl">
              <div className="article-prose">
                {news.content.split("\n\n").map((paragraph) => (
                  <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-8">
                <Link
                  href="/berita"
                  className="btn btn--dark"
                >
                  Semua Berita <ArrowRight size={16} weight="bold" />
                </Link>
                <Link href="/#kontak" className="btn btn--ghost">
                  Hubungi Kami
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </article>

      {related.length > 0 && (
        <section className="pb-24">
          <div className="container">
            <Reveal>
              <h2 className="mb-8 font-display text-2xl font-bold text-primary-900">
                Berita Terkait
              </h2>
            </Reveal>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((item, i) => (
                <Reveal key={item.id} delay={i * 0.06}>
                  <NewsCard news={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}