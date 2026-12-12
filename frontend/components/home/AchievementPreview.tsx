import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import { AchievementCarousel } from "@/components/AchievementCarousel";
import type { Achievement } from "@/lib/types";

export function AchievementPreview({ achievements }: { achievements: Achievement[] }) {
  if (achievements.length === 0) return null;
  return (
    <section
      id="prestasi"
      className="relative overflow-hidden bg-gradient-to-br from-primary-900 to-primary-800 py-24 text-white"
    >
      <div className="navy-radial pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="container relative">
        <Reveal>
          <div className="section-head">
            <span className="section-label section-label--light">Pencapaian</span>
            <h2 className="section-title section-title--light">Prestasi Siswa</h2>
            <p className="section-subtitle section-subtitle--light">
              Penghargaan yang diraih siswa-siswi kami di berbagai kompetisi, dari tingkat
              kabupaten hingga internasional.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <AchievementCarousel achievements={achievements} />
        </Reveal>

        <Reveal delay={0.15}>
          <div className="mt-10 text-center">
            <Link href="/prestasi" className="btn btn--outline">
              Lihat Semua Prestasi <ArrowRight size={16} weight="bold" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}