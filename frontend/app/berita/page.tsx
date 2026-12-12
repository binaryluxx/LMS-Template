import type { Metadata } from "next";
import { getNewsCategories, listNews } from "@/lib/api";
import { FeedShell } from "@/components/browser/FeedShell";
import { PageHero } from "@/components/PageHero";
import { Reveal } from "@/components/Reveal";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Berita & Kegiatan",
  description:
    "Ikuti perkembangan terbaru seputar kegiatan, pengumuman, dan prestasi institusi.",
  openGraph: {
    title: "Berita & Kegiatan",
    description: "Perkembangan terbaru seputar kegiatan, pengumuman, dan prestasi institusi.",
  },
};

export default async function BeritaPage() {
  const [initial, categories] = await Promise.all([listNews({ limit: 6 }), getNewsCategories()]);
  const filters = categories.map((category) => ({ label: category, value: category }));

  return (
    <>
      <PageHero
        eyebrow="Berita"
        title="Berita & Kegiatan"
        subtitle="Ikuti informasi terbaru seputar kegiatan, pengumuman, dan pencapaian institusi."
      />
      <section className="section-padding">
        <div className="container">
          <Reveal>
            <FeedShell
              module="berita"
              initial={initial}
              filters={filters}
              searchPlaceholder="Cari judul atau kata kunci berita..."
              emptyTitle="Belum ada berita"
              emptyDesc="Tambahkan berita melalui panel admin, atau ubah kata kunci dan kategori pencarian."
              gridClassName="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
              skeletonAspect="aspect-[5/3]"
              resultWord="berita"
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}