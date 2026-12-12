import { eq, sql } from "drizzle-orm";
import { db, dbReady } from "./client";
import { siteSettings, type SiteSettingsRow } from "./schema";

/**
 * Profil institusi yang bisa diedit admin. Tabel dibuat saat server start
 * (CREATE TABLE IF NOT EXISTS) karena database produksi memakai PGlite yang
 * tidak bisa dijalankan migrasi eksternal saat aplikasi hidup.
 */
export const DEFAULT_SITE_SETTINGS = {
  schoolName: "LMS",
  shortName: "LMS",
  fullName: "LMS — Learning Management System",
  tagline: "Learning Management System",
  description:
    "Template LMS modern untuk sekolah dan lembaga pendidikan: website publik, absensi guru, ujian online, dan panel admin.",
  profileText:
    "LMS Template adalah fondasi aplikasi pembelajaran modern yang bisa Anda sesuaikan untuk sekolah, pesantren, kampus, atau lembaga kursus. Semua konten dibiarkan kosong agar Anda mulai dari nol.\n\nKelola profil, program, berita, prestasi, galeri, akun, absensi guru, dan ujian online dari satu panel admin. Panduan integrasi lengkap tersedia di README.",
  officeHours: "Senin - Jumat: 08.00 - 16.00",
  address: "Alamat institusi Anda",
  email: "admin@example.com",
  phone: "",
  whatsapp: "",
  instagram: "",
  facebook: "",
  youtube: "",
  siswa: 0,
  pendidik: 0,
  tahunBerdiri: 0,
  prestasi: 0,
  programTitle: "Program",
  programSubtitle: "Tambahkan program unggulan institusi Anda melalui panel admin.",
  programs: [],
  testimonial: {
    quote: "",
    name: "",
    role: "",
  },
};

export async function ensureSiteSettings(): Promise<void> {
  await dbReady;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      id integer PRIMARY KEY,
      school_name varchar(160) NOT NULL,
      short_name varchar(80) NOT NULL,
      full_name varchar(255) NOT NULL,
      tagline varchar(120) NOT NULL,
      description text NOT NULL,
      profile_text text NOT NULL,
      office_hours text NOT NULL DEFAULT 'Senin - Jumat: 08.00 - 16.00',
      address varchar(400) NOT NULL,
      email varchar(160) NOT NULL,
      phone varchar(40) NOT NULL,
      whatsapp varchar(40) NOT NULL,
      instagram varchar(200) NOT NULL,
      facebook varchar(200) NOT NULL,
      youtube varchar(200) NOT NULL,
      siswa integer NOT NULL,
      pendidik integer NOT NULL,
      tahun_berdiri integer NOT NULL,
      prestasi integer NOT NULL,
      program_title varchar(160) NOT NULL DEFAULT 'Program',
      program_subtitle text NOT NULL DEFAULT 'Tambahkan program unggulan institusi Anda melalui panel admin.',
      programs jsonb NOT NULL DEFAULT '[]'::jsonb,
      testimonial jsonb NOT NULL DEFAULT '{}'::jsonb,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  // Tabel lama (dibuat sebelum Fitur #10) belum punya kolom jam operasional.
  await db.execute(sql`
    ALTER TABLE site_settings
    ADD COLUMN IF NOT EXISTS office_hours text NOT NULL
    DEFAULT 'Senin - Jumat: 08.00 - 16.00'
  `);
  await db.execute(sql`
    ALTER TABLE site_settings
    ADD COLUMN IF NOT EXISTS program_title varchar(160) NOT NULL DEFAULT 'Program'
  `);
  await db.execute(sql`
    ALTER TABLE site_settings
    ADD COLUMN IF NOT EXISTS program_subtitle text NOT NULL
    DEFAULT 'Tambahkan program unggulan institusi Anda melalui panel admin.'
  `);
  await db.execute(sql`
    ALTER TABLE site_settings
    ADD COLUMN IF NOT EXISTS programs jsonb NOT NULL DEFAULT '[]'::jsonb
  `);
  await db.execute(sql`
    ALTER TABLE site_settings
    ADD COLUMN IF NOT EXISTS testimonial jsonb NOT NULL DEFAULT '{}'::jsonb
  `);
  await db.execute(
    sql`UPDATE site_settings SET programs = ${JSON.stringify(DEFAULT_SITE_SETTINGS.programs)}::jsonb WHERE programs = '[]'::jsonb`,
  );
  await db.execute(
    sql`UPDATE site_settings SET testimonial = ${JSON.stringify(DEFAULT_SITE_SETTINGS.testimonial)}::jsonb WHERE testimonial = '{}'::jsonb`,
  );
  await db
    .insert(siteSettings)
    .values({ id: 1, ...DEFAULT_SITE_SETTINGS })
    .onConflictDoNothing();
}

export async function getSiteSettings(): Promise<SiteSettingsRow> {
  const row = await db.query.siteSettings.findFirst({ where: eq(siteSettings.id, 1) });
  if (row) return row;
  await ensureSiteSettings();
  const created = await db.query.siteSettings.findFirst({ where: eq(siteSettings.id, 1) });
  if (!created) throw new Error("site_settings tidak dapat dibuat");
  return created;
}

export function serializeSiteSettings(row: SiteSettingsRow) {
  return {
    schoolName: row.schoolName,
    shortName: row.shortName,
    fullName: row.fullName,
    tagline: row.tagline,
    description: row.description,
    profileText: row.profileText,
    officeHours: row.officeHours,
    address: row.address,
    email: row.email,
    phone: row.phone,
    whatsapp: row.whatsapp,
    instagram: row.instagram,
    facebook: row.facebook,
    youtube: row.youtube,
    siswa: row.siswa,
    pendidik: row.pendidik,
    tahunBerdiri: row.tahunBerdiri,
    prestasi: row.prestasi,
    programTitle: row.programTitle,
    programSubtitle: row.programSubtitle,
    programs: row.programs,
    testimonial: row.testimonial,
    updatedAt: row.updatedAt.toISOString(),
  };
}
