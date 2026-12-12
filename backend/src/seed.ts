import "dotenv/config";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth/password";
import { achievements, admins, galleries, news, teachers, users } from "./db/schema";
import { closeDb, db, dbReady } from "./db/client";
import { achievementSeed, gallerySeed, newsSeed } from "./seed-data";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";

// Akun demo minimal agar login & alur utama bisa dicoba. Ganti sebelum produksi.
const TEACHER_PASSWORD = "guru123";
const STUDENT_PASSWORD = "siswa123";
const teacherSeed = [{ name: "Guru Demo", nip: "NIP. 0000000000", username: "guru" }];
const studentSeed = [{ name: "Siswa Demo", username: "siswa", kelas: "Kelas VII-A" }];

async function seedAdmin(): Promise<void> {
  const existing = await db.query.admins.findFirst({
    where: eq(admins.username, ADMIN_USERNAME),
  });
  if (existing) {
    console.log(`[seed] Admin "${ADMIN_USERNAME}" sudah ada, dilewati.`);
    return;
  }
  await db.insert(admins).values({
    username: ADMIN_USERNAME,
    passwordHash: await hashPassword(ADMIN_PASSWORD),
    role: "superadmin",
  });
  console.log(`[seed] Admin dibuat: username="${ADMIN_USERNAME}" password="${ADMIN_PASSWORD}"`);
}

async function seedTeachers(): Promise<number> {
  let inserted = 0;
  for (const item of teacherSeed) {
    const result = await db
      .insert(teachers)
      .values({
        name: item.name,
        nip: item.nip,
        username: item.username,
        passwordHash: await hashPassword(TEACHER_PASSWORD),
      })
      .onConflictDoNothing({ target: teachers.username })
      .returning({ id: teachers.id });
    if (result.length > 0) inserted += 1;
  }
  if (inserted > 0) {
    console.log(`[seed] ${inserted} guru dibuat (password demo: "${TEACHER_PASSWORD}")`);
  }
  return inserted;
}

async function seedStudents(): Promise<number> {
  let inserted = 0;
  for (const item of studentSeed) {
    const result = await db
      .insert(users)
      .values({
        name: item.name,
        username: item.username,
        kelas: item.kelas,
        passwordHash: await hashPassword(STUDENT_PASSWORD),
      })
      .onConflictDoNothing({ target: users.username })
      .returning({ id: users.id });
    if (result.length > 0) inserted += 1;
  }
  if (inserted > 0) {
    console.log(`[seed] ${inserted} siswa dibuat (password demo: "${STUDENT_PASSWORD}")`);
  }
  return inserted;
}

async function seedNews(): Promise<number> {
  let inserted = 0;
  for (const item of newsSeed) {
    const result = await db
      .insert(news)
      .values({
        title: item.title,
        slug: item.slug,
        content: item.content,
        excerpt: item.excerpt,
        imageUrl: item.imageUrl,
        category: item.category,
        status: item.status as "DRAFT" | "PUBLISHED",
        metaTitle: item.metaTitle,
        metaDesc: item.metaDesc,
        createdAt: new Date(item.createdAt),
        updatedAt: new Date(item.updatedAt ?? item.createdAt),
      })
      .onConflictDoNothing({ target: news.slug })
      .returning({ id: news.id });
    if (result.length > 0) inserted += 1;
  }
  return inserted;
}

async function seedAchievements(): Promise<number> {
  let inserted = 0;
  for (const item of achievementSeed) {
    const result = await db
      .insert(achievements)
      .values({
        title: item.title,
        slug: item.slug,
        description: item.description,
        studentName: item.studentName,
        level: item.level as "KABUPATEN" | "PROVINSI" | "NASIONAL" | "INTERNASIONAL",
        date: item.date,
        imageUrl: item.imageUrl,
        status: item.status as "DRAFT" | "PUBLISHED",
        createdAt: new Date(item.createdAt),
      })
      .onConflictDoNothing({ target: achievements.slug })
      .returning({ id: achievements.id });
    if (result.length > 0) inserted += 1;
  }
  return inserted;
}

async function seedGalleries(): Promise<number> {
  let inserted = 0;
  for (const item of gallerySeed) {
    const result = await db
      .insert(galleries)
      .values({
        title: item.title,
        slug: item.slug,
        description: item.description,
        eventDate: item.eventDate,
        imageUrl: item.imageUrl,
        albumUrl: item.albumUrl ?? null,
        status: item.status as "DRAFT" | "PUBLISHED",
        createdAt: new Date(item.createdAt),
      })
      .onConflictDoNothing({ target: galleries.slug })
      .returning({ id: galleries.id });
    if (result.length > 0) inserted += 1;
  }
  return inserted;
}

async function main(): Promise<void> {
  await dbReady;
  await seedAdmin();
  await seedTeachers();
  await seedStudents();
  const newsCount = await seedNews();
  const achievementCount = await seedAchievements();
  const galleryCount = await seedGalleries();

  console.log(
    `[seed] Selesai. Berita baru: ${newsCount}, Prestasi baru: ${achievementCount}, Galeri baru: ${galleryCount}`,
  );
  await closeDb();
}

main().catch((error) => {
  console.error("[seed] Gagal:", error);
  process.exit(1);
});
