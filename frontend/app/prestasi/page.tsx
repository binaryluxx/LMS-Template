import type { Metadata } from "next";
import { achievementLevels, listAchievements } from "@/lib/api";
import { FeedShell } from "@/components/browser/FeedShell";
import { PageHero } from "@/components/PageHero";
import { Reveal } from "@/components/Reveal";
import { levelLabel } from "@/components/level";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Prestasi Siswa",
  description:
    "Daftar penghargaan dan prestasi yang diraih siswa di berbagai kompetisi.",
  openGraph: {
    title: "Prestasi Siswa",
    description: "Penghargaan dan prestasi siswa di berbagai kompetisi.",
  },
};

export default async function PrestasiPage() {
  const initial = await listAchievements({ limit: 6 });
  const filters = achievementLevels.map((level) => ({ label: levelLabel(level), value: level }));

  return (
    <>
      <PageHero
        eyebrow="Prestasi"
        title="Prestasi Siswa"
        subtitle="Kebanggaan kami atas penghargaan yang diraih siswa dari tingkat kabupaten, provinsi, nasional, hingga internasional."
      />
      <section className="section-padding">
        <div className="container">
          <Reveal>
            <FeedShell
              module="prestasi"
              initial={initial}
              filters={filters}
              searchPlaceholder="Cari prestasi atau nama siswa..."
              emptyTitle="Belum ada prestasi"
              emptyDesc="Tambahkan data prestasi melalui panel admin, atau ubah kata kunci dan level pencarian."
              gridClassName="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
              skeletonAspect="aspect-[16/10]"
              resultWord="prestasi"
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}