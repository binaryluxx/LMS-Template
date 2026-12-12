import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarBlank, Trophy, User } from "@/components/icons";
import { getAchievementDetail, listAchievements } from "@/lib/api";
import { formatDate, levelLabel, mediaImages } from "@/lib/format";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Reveal } from "@/components/Reveal";

export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const page = await listAchievements({ limit: 100 });
  return page.items.map((achievement) => ({ slug: achievement.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const achievement = await getAchievementDetail(slug);
  if (!achievement) {
    return { title: "Prestasi Tidak Ditemukan" };
  }
  return {
    title: achievement.title,
    description: achievement.description,
    openGraph: {
      title: achievement.title,
      description: achievement.description,
      type: "article",
      publishedTime: achievement.createdAt,
      images: [{ url: achievement.imageUrl }],
    },
  };
}

export default async function PrestasiDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const achievement = await getAchievementDetail(slug);

  if (!achievement) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: achievement.title,
    description: achievement.description,
    image: [achievement.imageUrl],
    datePublished: achievement.createdAt,
    author: {
      "@type": "Person",
      name: achievement.studentName,
    },
    inLanguage: "id",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DetailHeader
        crumb="Prestasi"
        backHref="/prestasi"
        backLabel="Kembali ke daftar prestasi"
        title={achievement.title}
        meta={
          <>
            <span className="inline-flex items-center gap-2 text-sm text-white/80">
              <User size={16} weight="fill" className="text-lime-400" />
              {achievement.studentName}
            </span>
            <span className="inline-flex items-center gap-2 text-sm text-white/80">
              <Trophy size={16} weight="fill" className="text-lime-400" />
              {levelLabel(achievement.level)}
            </span>
            <span className="inline-flex items-center gap-2 text-sm text-white/80">
              <CalendarBlank size={16} weight="fill" className="text-lime-400" />
              {formatDate(achievement.date)}
            </span>
          </>
        }
      />

      <article className="section-padding">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
            <Reveal>
              <div>
                <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200">
                  <MediaCarousel
                    images={mediaImages(achievement.images, achievement.imageUrl)}
                    alt={achievement.title}
                  />
                </div>
                <h2 className="mb-4 font-display text-2xl font-bold text-primary-900">
                  Tentang Prestasi Ini
                </h2>
                <div className="article-prose">
                  {achievement.description.split("\n\n").map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <h3 className="mb-4 font-display text-base font-bold text-primary-900">
                  Detail Pencapaian
                </h3>
                <dl className="space-y-5">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Siswa
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-800">
                      {achievement.studentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Level
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-800">
                      {levelLabel(achievement.level)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Tanggal
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-800">
                      {formatDate(achievement.date)}
                    </dd>
                  </div>
                </dl>
                <div className="my-5 h-px w-full bg-slate-200" />
                <Link
                  href="/prestasi"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 transition-all duration-200 hover:gap-3"
                >
                  Lihat prestasi lainnya <ArrowRight size={16} weight="bold" />
                </Link>
              </aside>
            </Reveal>
          </div>
        </div>
      </article>
    </>
  );
}