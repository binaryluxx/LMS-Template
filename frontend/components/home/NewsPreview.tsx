import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import { NewsCard } from "@/components/NewsCard";
import type { News } from "@/lib/types";

export function NewsPreview({ news }: { news: News[] }) {
  if (news.length === 0) return null;
  return (
    <section id="berita" className="section-padding">
      <div className="container">
        <Reveal>
          <div className="section-head">
            <span className="section-label">Informasi Terkini</span>
            <h2 className="section-title">Berita &amp; Kegiatan</h2>
            <p className="section-subtitle">
              Ikuti perkembangan terbaru dari kegiatan dan pencapaian institusi.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {news.map((item, i) => (
            <Reveal key={item.id} delay={(i % 3) * 0.08}>
              <NewsCard news={item} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15}>
          <div className="mt-10 text-center">
            <Link href="/berita" className="btn btn--ghost">
              Lihat Semua Berita <ArrowRight size={16} weight="bold" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}