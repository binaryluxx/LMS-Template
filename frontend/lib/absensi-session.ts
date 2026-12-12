import type { Teacher } from "@/lib/types";

const SESSION_KEY = "absensi_teacher_session";

// Cadangan bila localStorage diblokir (mode privat / webview): login tetap
// menyelesaikan navigasi dalam tab ini walau tidak bisa menyimpan permanen.
let memorySession: Teacher | null = null;

/** Sesi guru (frontend-first). Login riil via cookie HttpOnly di fase backend.
 *  Disimpan di localStorage agar akun DIINGAT (tidak perlu login ulang tiap buka browser).
 *  Untuk ganti akun: log out dulu, baru login lagi. */
export function getSession(): Teacher | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as Teacher;
  } catch {
    // localStorage diblokir; pakai sesi di memori
  }
  return memorySession;
}

export function setSession(teacher: Teacher): void {
  memorySession = teacher;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(teacher));
  } catch {
    // localStorage diblokir; sesi memori sudah cukup untuk tab ini
  }
}

export function clearSession(): void {
  memorySession = null;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // abaikan
  }
}