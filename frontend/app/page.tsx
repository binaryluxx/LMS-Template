import { getRecentAchievements, getRecentGalleries, getRecentNews } from "@/lib/api";
import { Hero } from "@/components/home/Hero";
import { Profil } from "@/components/home/Profil";
import { Program } from "@/components/home/Program";
import { NewsPreview } from "@/components/home/NewsPreview";
import { AchievementPreview } from "@/components/home/AchievementPreview";
import { GalleryPreview } from "@/components/home/GalleryPreview";
import { Testimonial } from "@/components/home/Testimonial";
import { Kontak } from "@/components/home/Kontak";

export const revalidate = 60;

export default async function HomePage() {
  const [news, achievements, galleries] = await Promise.all([
    getRecentNews(3),
    getRecentAchievements(6),
    getRecentGalleries(6),
  ]);

  return (
    <>
      <Hero />
      <Profil />
      <Program />
      <NewsPreview news={news} />
      <AchievementPreview achievements={achievements} />
      <GalleryPreview galleries={galleries} />
      <Testimonial />
      <Kontak />
    </>
  );
}