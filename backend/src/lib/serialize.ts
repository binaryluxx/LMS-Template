import type {
  AchievementRow,
  GalleryRow,
  NewsRow,
} from "../db/schema";

export interface NewsDto {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  imageUrl: string;
  images: string[];
  category: string;
  status: string;
  metaTitle: string;
  metaDesc: string;
  createdAt: string;
  updatedAt: string;
}

export interface AchievementDto {
  id: string;
  title: string;
  slug: string;
  description: string;
  studentName: string;
  level: string;
  date: string;
  imageUrl: string;
  images: string[];
  status: string;
  createdAt: string;
}

export interface GalleryDto {
  id: string;
  title: string;
  slug: string;
  description: string;
  eventDate: string;
  imageUrl: string;
  images: string[];
  albumUrl?: string;
  status: string;
  createdAt: string;
}

function imageList(row: { imageUrl: string; images: string[] }): string[] {
  return row.images.length > 0 ? row.images : [row.imageUrl];
}

export function serializeNews(row: NewsRow): NewsDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content,
    excerpt: row.excerpt,
    imageUrl: row.imageUrl,
    images: imageList(row),
    category: row.category,
    status: row.status,
    metaTitle: row.metaTitle,
    metaDesc: row.metaDesc,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeAchievement(row: AchievementRow): AchievementDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    studentName: row.studentName,
    level: row.level,
    date: row.date,
    imageUrl: row.imageUrl,
    images: imageList(row),
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

export function serializeGallery(row: GalleryRow): GalleryDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    eventDate: row.eventDate,
    imageUrl: row.imageUrl,
    images: imageList(row),
    albumUrl: row.albumUrl ?? undefined,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}