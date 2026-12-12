import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { achievements, galleries, news } from "../db/schema";
import { db } from "../db/client";
import { getSiteSettings, serializeSiteSettings } from "../db/site-settings";
import { cache } from "../cache/redis";
import { buildCursorPage, decodeCursor, type CursorPage } from "../lib/cursor";
import { serializeAchievement, serializeGallery, serializeNews } from "../lib/serialize";

const CACHE_TTL_SECONDS = 3600;

const listBase = {
  search: z.string().trim().max(120).optional().default(""),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(6),
};

const newsQuerySchema = z.object({ ...listBase, category: z.string().trim().max(80).optional() });
const achievementQuerySchema = z.object({
  ...listBase,
  level: z
    .enum(["KABUPATEN", "PROVINSI", "NASIONAL", "INTERNASIONAL"])
    .optional(),
});
const galleryQuerySchema = z.object({
  ...listBase,
  year: z.string().regex(/^\d{4}$/).optional(),
});

function escapeLike(value: string): string {
  return value.replace(/([\\%_])/g, "\\$1");
}

type CachedReply = FastifyReply;

async function sendOrCache(
  reply: CachedReply,
  cacheKey: string,
  ttlSeconds: number,
  build: () => Promise<unknown>,
): Promise<unknown> {
  const cached = await cache.get<any>(cacheKey);
  if (cached !== null) return reply.send(cached);
  const payload = await build();
  await cache.set(cacheKey, payload, ttlSeconds);
  return reply.send(payload);
}

/* ------------------------------ News ------------------------------ */

export async function publicNewsRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/news", async (request, reply) => {
    const parse = newsQuerySchema.safeParse(request.query);
    if (!parse.success) {
      return reply.code(400).send({ error: "Parameter tidak valid" });
    }
    const { search, category, cursor, limit } = parse.data;
    const offset = decodeCursor(cursor);
    const cacheKey = `news:list:v1:${JSON.stringify({ search, category, cursor, limit })}`;

    return sendOrCache(reply, cacheKey, CACHE_TTL_SECONDS, async () => {
      const conditions = [eq(news.status, "PUBLISHED")];
      if (category) conditions.push(eq(news.category, category));
      if (search) {
        const term = `%${escapeLike(search)}%`;
        conditions.push(
          or(ilike(news.title, term), ilike(news.excerpt, term), ilike(news.content, term))!,
        );
      }
      const where = and(...conditions);

      const rows = await db
        .select()
        .from(news)
        .where(where)
        .orderBy(desc(news.createdAt), desc(news.id))
        .limit(limit + 1)
        .offset(offset);

      const total = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(news)
        .where(where)
        .then((r) => r[0]?.count ?? 0);

      const hasMore = rows.length > limit;
      return buildCursorPage(
        rows.map(serializeNews),
        hasMore,
        offset,
        limit,
        total,
      );
    });
  });

  app.get("/api/news/categories", async (request, reply) => {
    return sendOrCache(reply, "news:categories", CACHE_TTL_SECONDS, async () => {
      const rows = await db
        .select({ category: news.category })
        .from(news)
        .where(eq(news.status, "PUBLISHED"))
        .groupBy(news.category)
        .orderBy(news.category);
      return { items: rows.map((r) => r.category) };
    });
  });

  app.get("/api/news/:slug", async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const cacheKey = `news:detail:${slug}`;
    return sendOrCache(reply, cacheKey, CACHE_TTL_SECONDS, async () => {
      const row = await db.query.news.findFirst({
        where: and(eq(news.slug, slug), eq(news.status, "PUBLISHED")),
      });
      if (!row) {
        return reply.code(404).send({ error: "Berita tidak ditemukan" });
      }
      return serializeNews(row);
    });
  });
}

/* --------------------------- Achievements --------------------------- */

export async function publicAchievementRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/achievements/levels", async (request, reply) => {
    return sendOrCache(reply, "achievements:levels", CACHE_TTL_SECONDS, async () => ({
      items: ["KABUPATEN", "PROVINSI", "NASIONAL", "INTERNASIONAL"],
    }));
  });

  app.get("/api/achievements", async (request, reply) => {
    const parse = achievementQuerySchema.safeParse(request.query);
    if (!parse.success) {
      return reply.code(400).send({ error: "Parameter tidak valid" });
    }
    const { search, level, cursor, limit } = parse.data;
    const offset = decodeCursor(cursor);
    const cacheKey = `achievements:list:v1:${JSON.stringify({ search, level, cursor, limit })}`;

    return sendOrCache(reply, cacheKey, CACHE_TTL_SECONDS, async () => {
      const conditions = [eq(achievements.status, "PUBLISHED")];
      if (level) conditions.push(eq(achievements.level, level));
      if (search) {
        const term = `%${escapeLike(search)}%`;
        conditions.push(
          or(
            ilike(achievements.title, term),
            ilike(achievements.studentName, term),
            ilike(achievements.description, term),
          )!,
        );
      }
      const where = and(...conditions);

      const rows = await db
        .select()
        .from(achievements)
        .where(where)
        .orderBy(desc(achievements.date), desc(achievements.id))
        .limit(limit + 1)
        .offset(offset);

      const total = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(achievements)
        .where(where)
        .then((r) => r[0]?.count ?? 0);

      const hasMore = rows.length > limit;
      return buildCursorPage(
        rows.map(serializeAchievement),
        hasMore,
        offset,
        limit,
        total,
      );
    });
  });

  app.get("/api/achievements/:slug", async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const cacheKey = `achievements:detail:${slug}`;
    return sendOrCache(reply, cacheKey, CACHE_TTL_SECONDS, async () => {
      const row = await db.query.achievements.findFirst({
        where: and(eq(achievements.slug, slug), eq(achievements.status, "PUBLISHED")),
      });
      if (!row) {
        return reply.code(404).send({ error: "Prestasi tidak ditemukan" });
      }
      return serializeAchievement(row);
    });
  });
}

/* ----------------------------- Galleries ----------------------------- */

export async function publicGalleryRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/galleries/years", async (request, reply) => {
    return sendOrCache(reply, "galleries:years", CACHE_TTL_SECONDS, async () => {
      const rows = await db
        .select({
          year: sql<string>`EXTRACT(YEAR FROM ${galleries.eventDate})::int::text`,
        })
        .from(galleries)
        .where(eq(galleries.status, "PUBLISHED"))
        .groupBy(sql`EXTRACT(YEAR FROM ${galleries.eventDate})`)
        .orderBy(desc(sql`EXTRACT(YEAR FROM ${galleries.eventDate})`));
      return { items: rows.map((r) => r.year) };
    });
  });

  app.get("/api/galleries", async (request, reply) => {
    const parse = galleryQuerySchema.safeParse(request.query);
    if (!parse.success) {
      return reply.code(400).send({ error: "Parameter tidak valid" });
    }
    const { search, year, cursor, limit } = parse.data;
    const offset = decodeCursor(cursor);
    const cacheKey = `galleries:list:v1:${JSON.stringify({ search, year, cursor, limit })}`;

    return sendOrCache(reply, cacheKey, CACHE_TTL_SECONDS, async () => {
      const conditions = [eq(galleries.status, "PUBLISHED")];
      if (year) {
        conditions.push(sql`EXTRACT(YEAR FROM ${galleries.eventDate})::int::text = ${year}`);
      }
      if (search) {
        const term = `%${escapeLike(search)}%`;
        conditions.push(
          or(ilike(galleries.title, term), ilike(galleries.description, term))!,
        );
      }
      const where = and(...conditions);

      const rows = await db
        .select()
        .from(galleries)
        .where(where)
        .orderBy(desc(galleries.eventDate), desc(galleries.id))
        .limit(limit + 1)
        .offset(offset);

      const total = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(galleries)
        .where(where)
        .then((r) => r[0]?.count ?? 0);

      const hasMore = rows.length > limit;
      return buildCursorPage(rows.map(serializeGallery), hasMore, offset, limit, total);
    });
  });

  app.get("/api/galleries/:slug", async (request, reply) => {
    const { slug } = request.params as { slug: string };
    const cacheKey = `galleries:detail:${slug}`;
    return sendOrCache(reply, cacheKey, CACHE_TTL_SECONDS, async () => {
      const row = await db.query.galleries.findFirst({
        where: and(eq(galleries.slug, slug), eq(galleries.status, "PUBLISHED")),
      });
      if (!row) {
        return reply.code(404).send({ error: "Galeri tidak ditemukan" });
      }
      return serializeGallery(row);
    });
  });
}

export type { CursorPage };
export type PublicRequest = FastifyRequest;

export async function publicSettingsRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/settings", async (_request, reply) => {
    const row = await getSiteSettings();
    return reply.send(serializeSiteSettings(row));
  });
}