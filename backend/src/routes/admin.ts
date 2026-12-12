import type { FastifyInstance } from "fastify";
import { randomBytes } from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import ExcelJS from "exceljs";
import { achievements, classes, galleries, news, schedule, siteSettings, teachers, users } from "../db/schema";
import { db } from "../db/client";
import { getSiteSettings, serializeSiteSettings } from "../db/site-settings";
import { requireAdmin } from "../auth/guard";
import { cache } from "../cache/redis";
import { buildCursorPage, decodeCursor } from "../lib/cursor";
import { notifyRevalidation } from "../lib/revalidate";
import { sanitizeToSafeText } from "../lib/sanitize";
import { serializeAchievement, serializeGallery, serializeNews } from "../lib/serialize";
import { slugify, slugSuffix } from "../lib/slug";
import { imageUrlSchema, resolveImages } from "../lib/upload";
import { hashPassword } from "../auth/password";

const statusSchema = z.enum(["DRAFT", "PUBLISHED"]);
const levelSchema = z.enum(["KABUPATEN", "PROVINSI", "NASIONAL", "INTERNASIONAL"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus YYYY-MM-DD");
const imageRefSchema = imageUrlSchema.or(z.literal("")).optional();
const imagesSchema = z.array(imageUrlSchema).max(12).optional();

const externalUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "URL tidak valid. Gunakan tautan http(s) yang benar.");

const newsWriteSchema = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 karakter").max(255),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  content: z.string().trim().min(1, "Konten tidak boleh kosong").max(100_000),
  excerpt: z.string().trim().max(600).optional(),
  imageUrl: imageRefSchema,
  images: imagesSchema,
  category: z.string().trim().max(80).optional(),
  status: statusSchema.optional(),
  metaTitle: z.string().trim().max(255).optional(),
  metaDesc: z.string().trim().max(600).optional(),
});

const achievementWriteSchema = z.object({
  title: z.string().trim().min(3).max(255),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().trim().min(1).max(100_000),
  studentName: z.string().trim().min(1).max(255),
  level: levelSchema,
  date: dateSchema,
  imageUrl: imageRefSchema,
  images: imagesSchema,
  status: statusSchema.optional(),
});

const galleryWriteSchema = z.object({
  title: z.string().trim().min(3).max(255),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  description: z.string().trim().min(1).max(100_000),
  eventDate: dateSchema,
  imageUrl: imageRefSchema,
  images: imagesSchema,
  albumUrl: externalUrlSchema.optional(),
  status: statusSchema.optional(),
});

const listQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(24).optional().default(12),
  status: statusSchema.optional(),
});

function snippet(text: string, max = 220): string {
  const clean = sanitizeToSafeText(text).replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}...` : clean;
}

function modulePaths(publicModule: "berita" | "prestasi" | "galeri", itemSlug?: string): string[] {
  const paths = ["/", `/${publicModule}`, "/sitemap.xml"];
  if (itemSlug) paths.push(`/${publicModule}/${itemSlug}`);
  return paths;
}

async function invalidateModule(prefix: string): Promise<void> {
  await cache.delPrefix(prefix);
}

 
async function uniqueSlug(tableRef: any, base: string, excludeId?: string): Promise<string> {
  let candidate = base;
  for (let i = 0; i < 20; i += 1) {
    const conditions: any[] = [eq(tableRef.slug, candidate)];
    if (excludeId) conditions.push(ne(tableRef.id, excludeId));
    const existing = await db
      .select({ id: tableRef.id })
      .from(tableRef)
      .where(and(...conditions))
      .limit(1);
    if (existing.length === 0) return candidate;
    candidate = `${base}-${slugSuffix()}`;
  }
  return `${base}-${slugSuffix()}`;
}

const settingsWriteSchema = z.object({
  schoolName: z.string().trim().min(2).max(160),
  shortName: z.string().trim().min(2).max(80),
  fullName: z.string().trim().min(2).max(255),
  tagline: z.string().trim().max(120),
  description: z.string().trim().min(10).max(2000),
  profileText: z.string().trim().min(10).max(5000),
  officeHours: z.string().trim().min(1).max(500),
  address: z.string().trim().min(5).max(400),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40),
  whatsapp: z.string().trim().max(40),
  instagram: z.string().trim().max(200),
  facebook: z.string().trim().max(200),
  youtube: z.string().trim().max(200),
  siswa: z.coerce.number().int().min(0).max(100000),
  pendidik: z.coerce.number().int().min(0).max(10000),
  tahunBerdiri: z.coerce.number().int().min(0).max(500),
  prestasi: z.coerce.number().int().min(0).max(100000),
  programTitle: z.string().trim().min(2).max(160),
  programSubtitle: z.string().trim().max(500),
  programs: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(160),
        desc: z.string().trim().min(1).max(600),
        image: z.string().trim().min(1).max(600),
        icon: z.string().trim().max(40),
        wide: z.boolean().optional().default(false),
      }),
    )
    .min(1)
    .max(12),
  testimonial: z.object({
    quote: z.string().trim().min(5).max(1000),
    name: z.string().trim().min(1).max(120),
    role: z.string().trim().min(1).max(120),
  }),
});

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAdmin);

  /* --------------------------- Profil sekolah --------------------------- */

  app.put("/settings", async (request, reply) => {
    const parse = settingsWriteSchema.safeParse(request.body);
    if (!parse.success) {
      return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    }
    await db
      .update(siteSettings)
      .set({ ...parse.data, updatedAt: new Date() })
      .where(eq(siteSettings.id, 1));
    const row = await getSiteSettings();
    return reply.send(serializeSiteSettings(row));
  });

  /* ------------------------------ News ------------------------------ */

  app.get("/news", async (request, reply) => {
    const parse = listQuerySchema.safeParse(request.query);
    if (!parse.success) return reply.code(400).send({ error: "Parameter tidak valid" });
    const offset = decodeCursor(parse.data.cursor);
    const limit = parse.data.limit;
    const conditions = parse.data.status ? [eq(news.status, parse.data.status)] : [];
    const where = conditions.length ? and(...conditions) : undefined;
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
    return buildCursorPage(rows.map(serializeNews), rows.length > limit, offset, limit, total);
  });

  app.get("/news/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const row = await db.query.news.findFirst({ where: eq(news.id, id) });
    if (!row) return reply.code(404).send({ error: "Berita tidak ditemukan" });
    return serializeNews(row);
  });

  app.post("/news", async (request, reply) => {
    const parse = newsWriteSchema.safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;
    const title = sanitizeToSafeText(body.title);
    const content = sanitizeToSafeText(body.content);
    const excerpt = body.excerpt ? sanitizeToSafeText(body.excerpt) : snippet(content);
    const category = (body.category ?? "Kegiatan").trim();
    const baseSlug = body.slug || slugify(title) || `berita-${slugSuffix()}`;
    const slug = await uniqueSlug(news, baseSlug);
    const { imageUrl, images } = resolveImages(body.imageUrl, body.images);

    const [row] = await db
      .insert(news)
      .values({
        title,
        slug,
        content,
        excerpt,
        imageUrl,
        images,
        category,
        status: body.status ?? "DRAFT",
        metaTitle: body.metaTitle ? sanitizeToSafeText(body.metaTitle) : title,
        metaDesc: body.metaDesc ? sanitizeToSafeText(body.metaDesc) : excerpt,
      })
      .returning();
    if (!row) return reply.code(500).send({ error: "Gagal menyimpan" });

    await invalidateModule("news:");
    if (row.status === "PUBLISHED") {
      await notifyRevalidation(modulePaths("berita", row.slug));
    }
    return reply.code(201).send(serializeNews(row));
  });

  app.put("/news/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.news.findFirst({ where: eq(news.id, id) });
    if (!existing) return reply.code(404).send({ error: "Berita tidak ditemukan" });

    const parse = newsWriteSchema.partial().safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;

    const title = body.title != null ? sanitizeToSafeText(body.title) : existing.title;
    const content = body.content != null ? sanitizeToSafeText(body.content) : existing.content;
    const excerpt =
      body.excerpt != null ? sanitizeToSafeText(body.excerpt) : body.content != null ? snippet(content) : existing.excerpt;
    const category = body.category != null ? body.category.trim() : existing.category;
    const { imageUrl, images } = resolveImages(
      body.imageUrl != null ? body.imageUrl : existing.imageUrl,
      body.images ?? (body.imageUrl != null ? undefined : existing.images),
    );
    const status = body.status ?? existing.status;

    let slug = existing.slug;
    if (body.slug && body.slug !== existing.slug) {
      slug = await uniqueSlug(news, body.slug, existing.id);
    }

    const [row] = await db
      .update(news)
      .set({
        title,
        slug,
        content,
        excerpt,
        imageUrl,
        images,
        category,
        status,
        metaTitle:
          body.metaTitle != null
            ? sanitizeToSafeText(body.metaTitle)
            : body.title != null
              ? title
              : existing.metaTitle,
        metaDesc:
          body.metaDesc != null
            ? sanitizeToSafeText(body.metaDesc)
            : body.title != null || body.excerpt != null
              ? excerpt
              : existing.metaDesc,
        updatedAt: new Date(),
      })
      .where(eq(news.id, existing.id))
      .returning();
    if (!row) return reply.code(404).send({ error: "Berita tidak ditemukan" });

    await invalidateModule("news:");
    if (row.status === "PUBLISHED" || existing.status === "PUBLISHED") {
      await notifyRevalidation(modulePaths("berita", row.slug));
    }
    return reply.send(serializeNews(row));
  });

  app.delete("/news/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.news.findFirst({ where: eq(news.id, id) });
    if (!existing) return reply.code(404).send({ error: "Berita tidak ditemukan" });
    await db.delete(news).where(eq(news.id, existing.id));
    await invalidateModule("news:");
    await notifyRevalidation(modulePaths("berita", existing.slug));
    return reply.send({ ok: true });
  });

  /* --------------------------- Achievements --------------------------- */

  app.get("/achievements", async (request, reply) => {
    const parse = listQuerySchema.safeParse(request.query);
    if (!parse.success) return reply.code(400).send({ error: "Parameter tidak valid" });
    const offset = decodeCursor(parse.data.cursor);
    const limit = parse.data.limit;
    const conditions = parse.data.status ? [eq(achievements.status, parse.data.status)] : [];
    const where = conditions.length ? and(...conditions) : undefined;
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
    return buildCursorPage(rows.map(serializeAchievement), rows.length > limit, offset, limit, total);
  });

  app.get("/achievements/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const row = await db.query.achievements.findFirst({ where: eq(achievements.id, id) });
    if (!row) return reply.code(404).send({ error: "Prestasi tidak ditemukan" });
    return serializeAchievement(row);
  });

  app.post("/achievements", async (request, reply) => {
    const parse = achievementWriteSchema.safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;
    const baseSlug = body.slug || slugify(body.title) || `prestasi-${slugSuffix()}`;
    const slug = await uniqueSlug(achievements, baseSlug);
    const { imageUrl, images } = resolveImages(body.imageUrl, body.images);

    const [row] = await db
      .insert(achievements)
      .values({
        title: sanitizeToSafeText(body.title),
        slug,
        description: sanitizeToSafeText(body.description),
        studentName: sanitizeToSafeText(body.studentName),
        level: body.level,
        date: body.date,
        imageUrl,
        images,
        status: body.status ?? "DRAFT",
      })
      .returning();
    if (!row) return reply.code(500).send({ error: "Gagal menyimpan" });

    await invalidateModule("achievements:");
    if (row.status === "PUBLISHED") {
      await notifyRevalidation(modulePaths("prestasi", row.slug));
    }
    return reply.code(201).send(serializeAchievement(row));
  });

  app.put("/achievements/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.achievements.findFirst({ where: eq(achievements.id, id) });
    if (!existing) return reply.code(404).send({ error: "Prestasi tidak ditemukan" });

    const parse = achievementWriteSchema.partial().safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;

    let slug = existing.slug;
    if (body.slug && body.slug !== existing.slug) {
      slug = await uniqueSlug(achievements, body.slug, existing.id);
    }
    const { imageUrl, images } = resolveImages(
      body.imageUrl != null ? body.imageUrl : existing.imageUrl,
      body.images ?? (body.imageUrl != null ? undefined : existing.images),
    );

    const [row] = await db
      .update(achievements)
      .set({
        title: body.title != null ? sanitizeToSafeText(body.title) : existing.title,
        slug,
        description: body.description != null ? sanitizeToSafeText(body.description) : existing.description,
        studentName: body.studentName != null ? sanitizeToSafeText(body.studentName) : existing.studentName,
        level: body.level ?? existing.level,
        date: body.date ?? existing.date,
        imageUrl,
        images,
        status: body.status ?? existing.status,
      })
      .where(eq(achievements.id, existing.id))
      .returning();
    if (!row) return reply.code(404).send({ error: "Prestasi tidak ditemukan" });

    await invalidateModule("achievements:");
    if (row.status === "PUBLISHED" || existing.status === "PUBLISHED") {
      await notifyRevalidation(modulePaths("prestasi", row.slug));
    }
    return reply.send(serializeAchievement(row));
  });

  app.delete("/achievements/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.achievements.findFirst({ where: eq(achievements.id, id) });
    if (!existing) return reply.code(404).send({ error: "Prestasi tidak ditemukan" });
    await db.delete(achievements).where(eq(achievements.id, existing.id));
    await invalidateModule("achievements:");
    await notifyRevalidation(modulePaths("prestasi", existing.slug));
    return reply.send({ ok: true });
  });

  /* ----------------------------- Galleries ----------------------------- */

  app.get("/galleries", async (request, reply) => {
    const parse = listQuerySchema.safeParse(request.query);
    if (!parse.success) return reply.code(400).send({ error: "Parameter tidak valid" });
    const offset = decodeCursor(parse.data.cursor);
    const limit = parse.data.limit;
    const conditions = parse.data.status ? [eq(galleries.status, parse.data.status)] : [];
    const where = conditions.length ? and(...conditions) : undefined;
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
    return buildCursorPage(rows.map(serializeGallery), rows.length > limit, offset, limit, total);
  });

  app.get("/galleries/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const row = await db.query.galleries.findFirst({ where: eq(galleries.id, id) });
    if (!row) return reply.code(404).send({ error: "Galeri tidak ditemukan" });
    return serializeGallery(row);
  });

  app.post("/galleries", async (request, reply) => {
    const parse = galleryWriteSchema.safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;
    const baseSlug = body.slug || slugify(body.title) || `galeri-${slugSuffix()}`;
    const slug = await uniqueSlug(galleries, baseSlug);
    const { imageUrl, images } = resolveImages(body.imageUrl, body.images);

    const [row] = await db
      .insert(galleries)
      .values({
        title: sanitizeToSafeText(body.title),
        slug,
        description: sanitizeToSafeText(body.description),
        eventDate: body.eventDate,
        imageUrl,
        images,
        albumUrl: body.albumUrl ? body.albumUrl.trim() : null,
        status: body.status ?? "DRAFT",
      })
      .returning();
    if (!row) return reply.code(500).send({ error: "Gagal menyimpan" });

    await invalidateModule("galleries:");
    if (row.status === "PUBLISHED") {
      await notifyRevalidation(modulePaths("galeri", row.slug));
    }
    return reply.code(201).send(serializeGallery(row));
  });

  app.put("/galleries/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.galleries.findFirst({ where: eq(galleries.id, id) });
    if (!existing) return reply.code(404).send({ error: "Galeri tidak ditemukan" });

    const parse = galleryWriteSchema.partial().safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;

    let slug = existing.slug;
    if (body.slug && body.slug !== existing.slug) {
      slug = await uniqueSlug(galleries, body.slug, existing.id);
    }
    const { imageUrl, images } = resolveImages(
      body.imageUrl != null ? body.imageUrl : existing.imageUrl,
      body.images ?? (body.imageUrl != null ? undefined : existing.images),
    );

    const [row] = await db
      .update(galleries)
      .set({
        title: body.title != null ? sanitizeToSafeText(body.title) : existing.title,
        slug,
        description: body.description != null ? sanitizeToSafeText(body.description) : existing.description,
        eventDate: body.eventDate ?? existing.eventDate,
        imageUrl,
        images,
        albumUrl: body.albumUrl != null ? (body.albumUrl.trim() || null) : (existing.albumUrl ?? null),
        status: body.status ?? existing.status,
      })
      .where(eq(galleries.id, existing.id))
      .returning();
    if (!row) return reply.code(404).send({ error: "Galeri tidak ditemukan" });

    await invalidateModule("galleries:");
    if (row.status === "PUBLISHED" || existing.status === "PUBLISHED") {
      await notifyRevalidation(modulePaths("galeri", row.slug));
    }
    return reply.send(serializeGallery(row));
  });

  app.delete("/galleries/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.galleries.findFirst({ where: eq(galleries.id, id) });
    if (!existing) return reply.code(404).send({ error: "Galeri tidak ditemukan" });
    await db.delete(galleries).where(eq(galleries.id, existing.id));
    await invalidateModule("galleries:");
    await notifyRevalidation(modulePaths("galeri", existing.slug));
    return reply.send({ ok: true });
  });

  /* ----------------------------- Siswa (users) ----------------------------- */

  const studentWriteSchema = z.object({
    name: z.string().trim().min(3, "Nama minimal 3 karakter").max(255),
    username: z.string().trim().min(3).max(80),
    password: z.string().min(6).max(128).optional(),
    kelas: z.string().trim().min(1).max(80),
    nis: z.string().trim().max(20).optional(),
    nisn: z.string().trim().max(20).optional(),
  });

  function serializeStudent(row: {
    id: string;
    name: string;
    username: string;
    kelas: string;
    role: string;
    nis?: string | null;
    nisn?: string | null;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      username: row.username,
      kelas: row.kelas,
      role: row.role,
      nis: row.nis ?? null,
      nisn: row.nisn ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  app.get("/students", async (request, reply) => {
    const parse = z
      .object({
        limit: z.coerce.number().int().min(1).max(200).optional().default(50),
        offset: z.coerce.number().int().min(0).optional().default(0),
      })
      .safeParse(request.query);
    if (!parse.success) return reply.code(400).send({ error: "Parameter tidak valid" });

    const rows = await db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(parse.data.limit)
      .offset(parse.data.offset);
    const total = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .then((r) => r[0]?.count ?? 0);
    return reply.send({ items: rows.map(serializeStudent), total });
  });

  app.get("/students/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const row = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!row) return reply.code(404).send({ error: "Siswa tidak ditemukan" });
    return serializeStudent(row);
  });

  app.post("/students", async (request, reply) => {
    const parse = studentWriteSchema.safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;

    const existing = await db.query.users.findFirst({ where: eq(users.username, body.username) });
    if (existing) return reply.code(409).send({ error: "Username sudah digunakan" });

    const plainPassword = body.password ?? randomBytes(6).toString("base64url");
    const [row] = await db
      .insert(users)
      .values({
        name: sanitizeToSafeText(body.name),
        username: body.username.trim().toLowerCase(),
        passwordHash: await hashPassword(plainPassword),
        passwordPlain: plainPassword,
        kelas: sanitizeToSafeText(body.kelas),
        nis: body.nis ? body.nis.trim() : null,
        nisn: body.nisn ? body.nisn.trim() : null,
      })
      .returning();
    if (!row) return reply.code(500).send({ error: "Gagal menyimpan siswa" });
    return reply.code(201).send(serializeStudent(row));
  });

  app.put("/students/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!existing) return reply.code(404).send({ error: "Siswa tidak ditemukan" });

    const parse = studentWriteSchema.partial().safeParse(request.body);
    if (!parse.success) return reply.code(400).send({ error: "Data tidak valid", detail: parse.error.flatten() });
    const body = parse.data;

    if (body.username) {
      const dup = await db.query.users.findFirst({
        where: and(eq(users.username, body.username.trim().toLowerCase()), ne(users.id, id)),
      });
      if (dup) return reply.code(409).send({ error: "Username sudah digunakan" });
    }

    const [row] = await db
      .update(users)
      .set({
        name: body.name != null ? sanitizeToSafeText(body.name) : existing.name,
        username:
          body.username != null ? body.username.trim().toLowerCase() : existing.username,
        kelas: body.kelas != null ? sanitizeToSafeText(body.kelas) : existing.kelas,
        nis: body.nis != null ? body.nis.trim() || null : existing.nis,
        nisn: body.nisn != null ? body.nisn.trim() || null : existing.nisn,
        ...(body.password
          ? { passwordHash: await hashPassword(body.password), passwordPlain: body.password }
          : {}),
      })
      .where(eq(users.id, id))
      .returning();
    if (!row) return reply.code(404).send({ error: "Siswa tidak ditemukan" });
    return reply.send(serializeStudent(row));
  });

  /* ----------------------------- Akun (export XLSX) ----------------------------- */

  const XLSX_CONTENT_TYPE =
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  async function buildAccountsWorkbook(jenis: "guru" | "siswa"): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(jenis === "guru" ? "Akun Guru" : "Akun Siswa");

    if (jenis === "guru") {
      ws.columns = [
        { header: "No", key: "no", width: 6 },
        { header: "Nama Guru", key: "nama", width: 34 },
        { header: "NIP", key: "nip", width: 16 },
        { header: "Username", key: "username", width: 26 },
        { header: "Password", key: "password", width: 16 },
        { header: "Mapel Utama", key: "mapel", width: 24 },
        { header: "Jam Terjadwal/Minggu", key: "jam", width: 18 },
        { header: "Wali Kelas", key: "wali", width: 16 },
      ];

      const rows = await db.select().from(teachers).orderBy(teachers.name);
      const hourRows = await db
        .select({ teacherId: schedule.teacherId, total: sql<number>`count(*)::int` })
        .from(schedule)
        .groupBy(schedule.teacherId);
      const hoursByTeacher = new Map(hourRows.map((r) => [r.teacherId, r.total]));
      const homeroomRows = await db
        .select({ teacherId: classes.homeroomTeacherId, name: classes.name })
        .from(classes);
      const homeroomByTeacher = new Map<string, string[]>();
      for (const row of homeroomRows) {
        if (!row.teacherId) continue;
        const list = homeroomByTeacher.get(row.teacherId) ?? [];
        list.push(row.name);
        homeroomByTeacher.set(row.teacherId, list);
      }

      for (const [index, teacher] of rows.entries()) {
        ws.addRow({
          no: index + 1,
          nama: teacher.name,
          nip: teacher.nip,
          username: teacher.username,
          password: teacher.passwordPlain ?? "-",
          mapel: teacher.mapelUtama ?? "-",
          jam: hoursByTeacher.get(teacher.id) ?? 0,
          wali: (homeroomByTeacher.get(teacher.id) ?? []).join(", ") || "-",
        });
      }
    } else {
      ws.columns = [
        { header: "No", key: "no", width: 6 },
        { header: "Nama Siswa", key: "nama", width: 34 },
        { header: "NIS", key: "nis", width: 10 },
        { header: "NISN", key: "nisn", width: 14 },
        { header: "Kelas", key: "kelas", width: 10 },
        { header: "Username", key: "username", width: 22 },
        { header: "Password", key: "password", width: 14 },
      ];

      const rows = await db
        .select()
        .from(users)
        .orderBy(users.kelas, users.name);
      for (const [index, student] of rows.entries()) {
        ws.addRow({
          no: index + 1,
          nama: student.name,
          nis: student.nis ?? "-",
          nisn: student.nisn ?? "-",
          kelas: student.kelas,
          username: student.username,
          password: student.passwordPlain ?? "-",
        });
      }
    }

    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF013399" } };
    headerRow.alignment = { vertical: "middle", horizontal: "center" };
    headerRow.height = 24;
    ws.views = [{ state: "frozen", ySplit: 1 }];

    return (await wb.xlsx.writeBuffer()) as unknown as Buffer;
  }

  app.get("/accounts/export", async (request, reply) => {
    const parse = z
      .object({ jenis: z.enum(["guru", "siswa"]).optional().default("guru") })
      .safeParse(request.query);
    if (!parse.success) return reply.code(400).send({ error: "Parameter tidak valid" });

    const buffer = await buildAccountsWorkbook(parse.data.jenis);
    reply.header("Content-Type", XLSX_CONTENT_TYPE);
    reply.header(
      "Content-Disposition",
      `attachment; filename="akun-${parse.data.jenis}-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    );
    return reply.send(buffer);
  });

  app.delete("/students/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!existing) return reply.code(404).send({ error: "Siswa tidak ditemukan" });
    await db.delete(users).where(eq(users.id, id));
    return reply.send({ ok: true });
  });
}