export const siteConfig = {
  name: "LMS",
  shortName: "LMS",
  fullName: "LMS — Learning Management System",
  tagline: "Learning Management System",
  description:
    "Template LMS modern untuk sekolah dan lembaga pendidikan: website publik, absensi guru, ujian online, dan panel admin.",
  // Atur NEXT_PUBLIC_SITE_URL di .env.local saat deploy.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:7777",
  email: "admin@example.com",
  address: "Alamat institusi Anda",
  adminRoute: "/admin",
  social: {
    facebook: "#",
    instagram: "#",
    youtube: "#",
    whatsapp: "#",
  },
};

export const navLinks = [
  { label: "Profil", href: "/#profil" },
  { label: "Program", href: "/#program" },
  { label: "Berita", href: "/berita" },
  { label: "Prestasi", href: "/prestasi" },
  { label: "Galeri", href: "/galeri" },
  { label: "Ujian", href: "/ujian" },
  { label: "Absensi Guru", href: "/absensi" },
  { label: "Kontak", href: "/#kontak" },
];

export const siteStats = {
  siswa: 0,
  pendidik: 0,
  tahunBerdiri: 0,
  prestasi: 0,
};
