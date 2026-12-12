import type { MetadataRoute } from "next";
import { listAchievements, listGalleries, listNews } from "@/lib/api";
import { siteConfig } from "@/lib/site";

type SitemapUrl = MetadataRoute.Sitemap[number];

function staticEntry(
  path: string,
  priority: number,
  frequency?: SitemapUrl["changeFrequency"],
): SitemapUrl {
  return {
    url: `${siteConfig.url}${path}`,
    lastModified: new Date(),
    changeFrequency: frequency,
    priority,
  };
}

function contentEntries(
  module: "berita" | "prestasi" | "galeri",
  items: { slug: string; createdAt: string }[],
): SitemapUrl[] {
  return items.map((item) => ({
    url: `${siteConfig.url}/${module}/${item.slug}`,
    lastModified: new Date(item.createdAt),
    changeFrequency: "daily",
    priority: 0.6,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [newsPage, achievementPage, galleryPage] = await Promise.all([
    listNews({ limit: 100 }),
    listAchievements({ limit: 100 }),
    listGalleries({ limit: 100 }),
  ]);

  return [
    staticEntry("", 1, "weekly"),
    staticEntry("/berita", 0.8),
    staticEntry("/prestasi", 0.8),
    staticEntry("/galeri", 0.7),
    ...contentEntries("berita", newsPage.items),
    ...contentEntries("prestasi", achievementPage.items),
    ...contentEntries("galeri", galleryPage.items),
  ];
}