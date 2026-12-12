import type { User } from "@/lib/types";

const SESSION_KEY = "ujian_student_session";
const DEVICE_KEY = "ujian_device_id";

// Cadangan bila localStorage diblokir (mode privat / webview): login tetap
// menyelesaikan navigasi dalam tab ini walau tidak bisa menyimpan permanen.
let memorySession: User | null = null;

/** Sesi siswa (frontend-first). Login riil via cookie HttpOnly di fase API.
 *  Disimpan di localStorage agar akun DIINGAT (tidak perlu login ulang tiap buka browser).
 *  Untuk ganti akun: log out dulu, baru login lagi. */
export function getSession(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as User;
  } catch {
    // localStorage diblokir; pakai sesi di memori
  }
  return memorySession;
}

export function setSession(user: User): void {
  memorySession = user;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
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

/** Identitas perangkat (persisten) untuk session-lock 1 akun 1 device. */
export function getDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}
