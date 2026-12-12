import { achievementSeed } from "@/lib/data/achievements";
import { newsSeed } from "@/lib/data/news";
import { gallerySeed } from "@/lib/data/galleries";
import { getYear } from "@/lib/format";
import type {
  Achievement,
  AchievementLevel,
  CursorPage,
  GalleryItem,
  ListParams,
  News,
} from "@/lib/types";

const PAGE_LIMIT = 6;
const MOCK_LATENCY = 280;

/**
 * Mode data frontend:
 * - "mock" (default): memakai data contoh, tanpa backend.
 * - "api": wajib API nyata; error ditampilkan apa adanya.
 * - "auto": mencoba API; otomatis memakai mock bila API tak terjangkau.
 */
const DATA_MODE = (process.env.NEXT_PUBLIC_DATA_MODE ?? "mock") as "mock" | "api" | "auto";

let apiUnavailable = false;
let warned = false;

function warnApiFallback(reason: unknown): void {
  if (warned) return;
  warned = true;
  console.warn(
    "[data] API tak terjangkau (" +
      (reason instanceof Error ? reason.message : String(reason)) +
      "). Beralih ke data contoh. Set NEXT_PUBLIC_DATA_MODE=api untuk memaksa.",
  );
}

function shouldUseApi(): boolean {
  if (DATA_MODE === "mock") return false;
  if (DATA_MODE === "api") return true;
  return !!process.env.NEXT_PUBLIC_API_URL && !apiUnavailable;
}

type ApiResult<T> = { ok: true; data: T } | { ok: false; notFound?: boolean };

async function callApi<T>(path: string, query: Record<string, string | undefined> = {}): Promise<ApiResult<T>> {
  // Saat build/SSR di server, pakai API internal langsung (domain utama belum tentu siap).
  const base =
    typeof window === "undefined"
      ? process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL
      : process.env.NEXT_PUBLIC_API_URL;
  if (!base) return { ok: false };
  const apiPath = path.startsWith("/api") ? path : `/api${path}`;
  const url = new URL(base + apiPath);
  for (const [key, value] of Object.entries(query)) {
    if (value) url.searchParams.set(key, value);
  }
  try {
    const res = await fetch(url.toString(), {
      // Server/SSR: cache 60 detik agar halaman publik tidak menembak API tiap
      // request (ratusan siswa). Di browser tetap no-store agar pencarian segar.
      ...(typeof window === "undefined"
        ? { next: { revalidate: 60 } }
        : { cache: "no-store" as const }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) return { ok: false, notFound: true };
    if (!res.ok) return { ok: false };
    return { ok: true, data: (await res.json()) as T };
  } catch (error) {
    if (DATA_MODE === "api") throw error;
    return { ok: false };
  }
}

async function withApiFallback<T>(mock: () => Promise<T>, call: () => Promise<ApiResult<T>>): Promise<T> {
  if (shouldUseApi()) {
    const result = await call();
    if (result.ok) return result.data;
    if (result.notFound) return null as T;
    if (DATA_MODE === "api") throw new Error("API tidak dapat diakses");
    apiUnavailable = true;
    warnApiFallback("koneksi gagal");
  }
  return mock();
}

/* ----------------------- Mock implementation ----------------------- */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Opaque cursor berbasis offset index. Kontrak identik dengan backend
// (base64 dari angka offset).
function encodeCursor(offset: number): string {
  return btoa(String(offset));
}

function decodeCursor(cursor?: string): number {
  if (!cursor) return 0;
  let raw: string | null = null;
  try {
    raw = atob(cursor);
  } catch {
    raw = cursor;
  }
  const n = raw ? parseInt(raw, 10) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function paginate<T>(items: T[], cursor: string | undefined, limit: number): CursorPage<T> {
  const start = decodeCursor(cursor);
  const end = start + limit;
  const slice = items.slice(start, end);
  return {
    items: slice,
    nextCursor: end < items.length ? encodeCursor(end) : null,
    prevCursor: start > 0 ? encodeCursor(Math.max(0, start - limit)) : null,
    total: items.length,
  };
}

async function mockListNews(params: ListParams): Promise<CursorPage<News>> {
  await sleep(MOCK_LATENCY);
  const limit = params.limit ?? PAGE_LIMIT;
  const q = (params.search ?? "").trim().toLowerCase();

  let items = newsSeed.filter((n) => n.status === "PUBLISHED");
  if (params.category) items = items.filter((n) => n.category === params.category);
  if (q) {
    items = items.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.excerpt.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q),
    );
  }
  items = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return paginate(items, params.cursor, limit);
}

async function mockListAchievements(params: ListParams): Promise<CursorPage<Achievement>> {
  await sleep(MOCK_LATENCY);
  const limit = params.limit ?? PAGE_LIMIT;
  const q = (params.search ?? "").trim().toLowerCase();

  let items = achievementSeed.filter((a) => a.status === "PUBLISHED");
  if (params.level) items = items.filter((a) => a.level === params.level);
  if (q) {
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.studentName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q),
    );
  }
  items = [...items].sort((a, b) => b.date.localeCompare(a.date));
  return paginate(items, params.cursor, limit);
}

async function mockListGalleries(params: ListParams): Promise<CursorPage<GalleryItem>> {
  await sleep(MOCK_LATENCY);
  const limit = params.limit ?? PAGE_LIMIT;
  const q = (params.search ?? "").trim().toLowerCase();

  let items = gallerySeed.filter((g) => g.status === "PUBLISHED");
  if (params.year) items = items.filter((g) => getYear(g.eventDate) === params.year);
  if (q) {
    items = items.filter(
      (g) => g.title.toLowerCase().includes(q) || g.description.toLowerCase().includes(q),
    );
  }
  items = [...items].sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  return paginate(items, params.cursor, limit);
}

/* --------------------------- Public API --------------------------- */

export async function listNews(params: ListParams = {}): Promise<CursorPage<News>> {
  return withApiFallback(
    () => mockListNews(params),
    () =>
      callApi<CursorPage<News>>("/news", {
        search: params.search,
        category: params.category,
        cursor: params.cursor,
        limit: params.limit?.toString(),
      }),
  );
}

export async function getNewsDetail(slug: string): Promise<News | null> {
  return withApiFallback(
    async () => {
      await sleep(MOCK_LATENCY);
      return newsSeed.find((n) => n.slug === slug && n.status === "PUBLISHED") ?? null;
    },
    () => callApi<News>(`/news/${encodeURIComponent(slug)}`),
  );
}

export async function getNewsCategories(): Promise<string[]> {
  return withApiFallback(
    async () => {
      const categories = new Set<string>();
      for (const n of newsSeed) {
        if (n.status === "PUBLISHED") categories.add(n.category);
      }
      return [...categories];
    },
    async () => {
      const result = await callApi<{ items: string[] }>("/news/categories");
      return result.ok ? { ok: true, data: result.data.items } : result;
    },
  );
}

export async function getRecentNews(limit = 3): Promise<News[]> {
  const page = await listNews({ limit });
  return page.items;
}

export async function getRelatedNews(current: News, limit = 3): Promise<News[]> {
  const same = await listNews({ category: current.category, limit });
  if (same.items.filter((n) => n.id !== current.id).length >= limit) {
    return same.items.filter((n) => n.id !== current.id).slice(0, limit);
  }
  const others = await listNews({ limit: limit * 2 });
  const merged = [...same.items, ...others.items].filter(
    (n, i, arr) => n.id !== current.id && arr.findIndex((x) => x.id === n.id) === i,
  );
  return merged.slice(0, limit);
}

export const achievementLevels: AchievementLevel[] = [
  "KABUPATEN",
  "PROVINSI",
  "NASIONAL",
  "INTERNASIONAL",
];

export async function listAchievements(params: ListParams = {}): Promise<CursorPage<Achievement>> {
  return withApiFallback(
    () => mockListAchievements(params),
    () =>
      callApi<CursorPage<Achievement>>("/achievements", {
        search: params.search,
        level: params.level,
        cursor: params.cursor,
        limit: params.limit?.toString(),
      }),
  );
}

export async function getAchievementDetail(slug: string): Promise<Achievement | null> {
  return withApiFallback(
    async () => {
      await sleep(MOCK_LATENCY);
      return achievementSeed.find((a) => a.slug === slug && a.status === "PUBLISHED") ?? null;
    },
    () => callApi<Achievement>(`/achievements/${encodeURIComponent(slug)}`),
  );
}

export async function getRecentAchievements(limit = 8): Promise<Achievement[]> {
  const page = await listAchievements({ limit });
  return page.items;
}

export async function listGalleries(params: ListParams = {}): Promise<CursorPage<GalleryItem>> {
  return withApiFallback(
    () => mockListGalleries(params),
    () =>
      callApi<CursorPage<GalleryItem>>("/galleries", {
        search: params.search,
        year: params.year,
        cursor: params.cursor,
        limit: params.limit?.toString(),
      }),
  );
}

export async function getGalleryDetail(slug: string): Promise<GalleryItem | null> {
  return withApiFallback(
    async () => {
      await sleep(MOCK_LATENCY);
      return gallerySeed.find((g) => g.slug === slug && g.status === "PUBLISHED") ?? null;
    },
    () => callApi<GalleryItem>(`/galleries/${encodeURIComponent(slug)}`),
  );
}

export async function getGalleryYears(): Promise<string[]> {
  return withApiFallback(
    async () => {
      const years = new Set<string>();
      for (const g of gallerySeed) {
        if (g.status === "PUBLISHED") years.add(getYear(g.eventDate));
      }
      return [...years].sort((a, b) => b.localeCompare(a));
    },
    async () => {
      const result = await callApi<{ items: string[] }>("/galleries/years");
      return result.ok ? { ok: true, data: result.data.items } : result;
    },
  );
}

export async function getRecentGalleries(limit = 6): Promise<GalleryItem[]> {
  const page = await listGalleries({ limit });
  return page.items;
}