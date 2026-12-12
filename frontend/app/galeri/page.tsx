import type { Metadata } from "next";
import { getGalleryYears, listGalleries } from "@/lib/api";
import { FeedShell } from "@/components/browser/FeedShell";
import { PageHero } from "@/components/PageHero";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Galeri Kegiatan",
  description: "Dokumentasi momen berkesan dari berbagai kegiatan institusi.",
  openGraph: {
    title: "Galeri Kegiatan",
    description: "Dokumentasi momen berkesan dari berbagai kegiatan institusi.",
  },
};

export default async function GaleriPage() {
  const [initial, years] = await Promise.all([listGalleries({ limit: 6 }), getGalleryYears()]);
  const filters = years.map((year) => ({ label: year, value: year }));

  return (
    <>
      <PageHero
        eyebrow="Galeri"
        title="Galeri Kegiatan"
        subtitle="Jejak dokumentasi momen berkesan dari berbagai kegiatan akademik, keagamaan, dan pengembangan bakat."
      />
      <section className="section-padding">
        <div className="container">
          <FeedShell
            module="galeri"
            initial={initial}
            filters={filters}
            searchPlaceholder="Cari judul dokumentasi..."
            emptyTitle="Belum ada galeri"
            emptyDesc="Tambahkan dokumentasi melalui panel admin, atau ubah kata kunci dan tahun pencarian."
            gridClassName="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3"
            skeletonAspect="aspect-[4/3]"
            resultWord="dokumentasi"
          />
        </div>
      </section>
    </>
  );
}