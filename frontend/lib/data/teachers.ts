import type { AttendanceStatus, Teacher } from "@/lib/types";

/**
 * Akun guru demo untuk mode mock. Ganti dengan data sekolah Anda, atau
 * kosongkan array bila memakai backend.
 */
export const teacherSeed: Teacher[] = [
  { id: "t1", name: "Guru Demo", nip: "NIP. 0000000000", username: "guru" },
];

export const mapelOptions = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "IPA Terpadu",
  "IPS Terpadu",
  "PAI",
  "PJOK",
  "Informatika",
];

export const kelasOptions = [
  "Kelas VII-A",
  "Kelas VII-B",
  "Kelas VIII-A",
  "Kelas VIII-B",
  "Kelas IX-A",
  "Kelas IX-B",
];

export const sessionOptions = [
  "Jam Ke 1-2 (07.30 - 09.00)",
  "Jam Ke 3-4 (09.15 - 10.45)",
  "Jam Ke 5-6 (11.00 - 12.30)",
  "Jam Ke 7-8 (13.30 - 15.00)",
];

export const statusOptions: Array<{ value: AttendanceStatus; label: string }> = [
  { value: "HADIR", label: "Hadir (Tepat Waktu)" },
  { value: "TERLAMBAT", label: "Hadir (Terlambat)" },
  { value: "IZIN", label: "Izin Resmi" },
  { value: "SAKIT", label: "Sakit" },
  { value: "TUGAS_LUAR", label: "Tugas Luar Sekolah" },
];

/** Koordinat geofence contoh. Sesuaikan dengan lokasi institusi Anda. */
export const SCHOOL_COORDS = { lat: 0, lng: 0 };
export const SCHOOL_GEOFENCE_METERS = 300;

/** Password akun guru demo untuk mode mock. */
export const MOCK_TEACHER_PASSWORD = "guru123";
