import { siteConfig, siteStats } from "./site";

export interface ProgramItem {
  title: string;
  desc: string;
  image: string;
  icon: string;
  wide: boolean;
}

export interface TestimonialItem {
  quote: string;
  name: string;
  role: string;
}

/** Profil institusi yang bisa diedit dari Dashboard Admin. */
export interface SiteSettings {
  schoolName: string;
  shortName: string;
  fullName: string;
  tagline: string;
  description: string;
  profileText: string;
  officeHours: string;
  address: string;
  email: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  youtube: string;
  siswa: number;
  pendidik: number;
  tahunBerdiri: number;
  prestasi: number;
  programTitle: string;
  programSubtitle: string;
  programs: ProgramItem[];
  testimonial: TestimonialItem;
  updatedAt?: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  schoolName: siteConfig.name,
  shortName: siteConfig.shortName,
  fullName: siteConfig.fullName,
  tagline: siteConfig.tagline,
  description: siteConfig.description,
  profileText:
    "LMS Template adalah fondasi aplikasi pembelajaran modern yang bisa Anda sesuaikan untuk sekolah, pesantren, kampus, atau lembaga kursus. Semua konten dibiarkan kosong agar Anda mulai dari nol.\n\nKelola profil, program, berita, prestasi, galeri, akun, absensi guru, dan ujian online dari satu panel admin. Panduan integrasi lengkap tersedia di README.",
  officeHours: "Senin - Jumat: 08.00 - 16.00",
  address: siteConfig.address,
  email: siteConfig.email,
  phone: "",
  whatsapp: "",
  instagram: "",
  facebook: "",
  youtube: "",
  siswa: siteStats.siswa,
  pendidik: siteStats.pendidik,
  tahunBerdiri: siteStats.tahunBerdiri,
  prestasi: siteStats.prestasi,
  programTitle: "Program",
  programSubtitle: "Tambahkan program unggulan institusi Anda melalui panel admin.",
  programs: [],
  testimonial: {
    quote: "",
    name: "",
    role: "",
  },
};
