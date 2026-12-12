import { attendanceSeed } from "@/lib/data/attendance";
import {
  MOCK_TEACHER_PASSWORD,
  SCHOOL_COORDS,
  SCHOOL_GEOFENCE_METERS,
  teacherSeed,
} from "@/lib/data/teachers";
import type {
  AttendanceRecord,
  AttendanceStatus,
  GeoPoint,
  Teacher,
  TeacherScheduleEntry,
} from "@/lib/types";
import { apiBase } from "@/lib/admin-api";
import { clearSession as clearStudentSession } from "@/lib/ujian-session";

/**
 * Adapter data absensi guru, mengikuti mode NEXT_PUBLIC_DATA_MODE:
 * - "mock": data contoh tanpa backend.
 * - "api" : wajib backend; error ditampilkan apa adanya.
 * - "auto": mencoba backend; jatuh ke mock bila tak terjangkau.
 */

const DATA_MODE = (process.env.NEXT_PUBLIC_DATA_MODE ?? "mock") as "mock" | "api" | "auto";

export class AttendanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AttendanceError";
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let apiUnavailable = false;

function shouldTryApi(): boolean {
  if (DATA_MODE === "mock") return false;
  return !apiUnavailable;
}

function markUnavailable(reason: unknown): void {
  apiUnavailable = true;
  console.warn(
    "[absensi] API tak terjangkau (" +
      (reason instanceof Error ? reason.message : String(reason)) +
      "). Memakai data contoh.",
  );
}

async function attendanceFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers =
    init?.body && !(init.body instanceof FormData)
      ? { "Content-Type": "application/json", ...init?.headers }
      : init?.headers;
  const res = await fetch(apiBase() + path, {
    ...init,
    credentials: "include",
    headers,
  });
  if (!res.ok) {
    let message = `Terjadi kesalahan (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // body bukan JSON
    }
    throw new AttendanceError(message);
  }
  return res.json() as Promise<T>;
}

/* --------------------------- Geofence util --------------------------- */

export function isInsideSchool(lat: number, lng: number): boolean {
  return distanceMeters(lat, lng, SCHOOL_COORDS.lat, SCHOOL_COORDS.lng) <= SCHOOL_GEOFENCE_METERS;
}

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function geoDistanceText(geo: GeoPoint): string {
  const meters = distanceMeters(geo.lat, geo.lng, SCHOOL_COORDS.lat, SCHOOL_COORDS.lng);
  return `${Math.round(meters)} m dari lokasi`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca foto."));
    reader.readAsDataURL(blob);
  });
}

/* ------------------------------ Login ------------------------------ */

function mockLogin(username: string, password: string): Teacher {
  const teacher = teacherSeed.find((t) => t.username === username.trim().toLowerCase());
  if (!teacher || password !== MOCK_TEACHER_PASSWORD) {
    throw new AttendanceError("Username atau password salah.");
  }
  return teacher;
}

export async function loginTeacher(username: string, password: string): Promise<Teacher> {
  if (shouldTryApi()) {
    try {
      const teacher = await attendanceFetch<Teacher>("/api/teachers/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      clearStudentSession();
      return teacher;
    } catch (err) {
      if (DATA_MODE === "api") throw err;
      if (err instanceof AttendanceError && err.message.includes("salah")) throw err;
      markUnavailable(err);
    }
  }
  await sleep(420);
  const teacher = mockLogin(username, password);
  clearStudentSession();
  return teacher;
}

/* --------------------------- Attendance ---------------------------- */

function mockToday(): Promise<AttendanceRecord[]> {
  return Promise.resolve([...attendanceSeed].sort((a, b) => b.serverTime.localeCompare(a.serverTime)));
}

function mockAll(): Promise<AttendanceRecord[]> {
  return Promise.resolve([...attendanceSeed].sort((a, b) => b.serverTime.localeCompare(a.serverTime)));
}

export async function logoutTeacher(): Promise<void> {
  if (!shouldTryApi()) return;
  try {
    await attendanceFetch<{ ok: boolean }>("/api/teachers/logout", { method: "POST" });
  } catch {
    // tetap berhenti secara lokal walau backend tak terjangkau
  }
}

/** Ubah password guru yang sedang login (password lama diverifikasi server). */
export async function changeTeacherPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  if (!shouldTryApi()) {
    throw new AttendanceError("Ubah password hanya tersedia saat terhubung ke server.");
  }
  await attendanceFetch<{ ok: boolean }>("/api/teachers/password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

/** Jadwal mengajar guru yang sedang login (dari roster sekolah). */
export async function getMySchedule(): Promise<TeacherScheduleEntry[]> {
  if (shouldTryApi()) {
    try {
      const res = await attendanceFetch<{ items: TeacherScheduleEntry[] }>(
        "/api/teachers/me/schedule",
      );
      return res.items;
    } catch (err) {
      if (DATA_MODE === "api") throw err;
      markUnavailable(err);
    }
  }
  return [];
}

export async function listAttendanceToday(): Promise<AttendanceRecord[]> {
  if (shouldTryApi()) {
    try {
      return await attendanceFetch<AttendanceRecord[]>("/api/attendance/today");
    } catch (err) {
      if (DATA_MODE === "api") throw err;
      markUnavailable(err);
    }
  }
  await sleep(350);
  return mockToday();
}

export async function listAllAttendance(): Promise<AttendanceRecord[]> {
  if (shouldTryApi()) {
    try {
      const res = await attendanceFetch<{ items: AttendanceRecord[] }>("/api/attendance");
      return res.items;
    } catch (err) {
      if (DATA_MODE === "api") throw err;
      markUnavailable(err);
    }
  }
  await sleep(350);
  return mockAll();
}

export interface AttendanceExportFilters {
  teacherId?: string;
  status?: string;
  from?: string;
  to?: string;
}

/** Unduh rekap absensi sebagai XLSX (admin). Foto selfie tertanam per baris. */
export async function downloadAttendanceXlsx(
  filters: AttendanceExportFilters = {},
): Promise<void> {
  const url = new URL(apiBase() + "/api/attendance/export");
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
  }
  const res = await fetch(url.toString(), { credentials: "include" });
  if (!res.ok) {
    let message = `Terjadi kesalahan (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // body bukan JSON
    }
    throw new AttendanceError(message);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = `absensi-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export interface SubmitAttendanceInput {
  teacher: Teacher;
  mapel: string;
  kelas: string;
  session: string;
  status: AttendanceStatus;
  materi: string;
  photoBlob: Blob;
  geo: GeoPoint;
}

async function mockSubmit(input: SubmitAttendanceInput): Promise<AttendanceRecord> {
  const serverTime = new Date().toISOString();
  const capturedMs = new Date(input.geo.capturedAt).getTime();
  const deltaMs = new Date(serverTime).getTime() - capturedMs;
  const verified =
    isInsideSchool(input.geo.lat, input.geo.lng) &&
    input.geo.accuracy <= 100 &&
    deltaMs >= 0 &&
    deltaMs <= 2 * 60 * 1000;

  const photoUrl = await blobToDataUrl(input.photoBlob);

  return {
    id: `a${Date.now()}`,
    teacherId: input.teacher.id,
    teacherName: input.teacher.name,
    mapel: input.mapel,
    kelas: input.kelas,
    session: input.session,
    status: input.status,
    materi: input.materi,
    photoUrl,
    geo: input.geo,
    serverTime,
    verified,
  };
}

export async function submitAttendance(input: SubmitAttendanceInput): Promise<AttendanceRecord> {
  if (DATA_MODE === "mock") return mockSubmit(input);

  const form = new FormData();
  form.append("file", input.photoBlob, "selfie.jpg");
  form.append("mapel", input.mapel);
  form.append("kelas", input.kelas);
  form.append("session", input.session);
  form.append("status", input.status);
  form.append("materi", input.materi);
  form.append("geoLat", String(input.geo.lat));
  form.append("geoLng", String(input.geo.lng));
  form.append("geoAccuracy", String(input.geo.accuracy));
  form.append("geoCapturedAt", input.geo.capturedAt);

  // Jangan pernah diam-diam mencatat ke mock saat absen (bisa menipu admin).
  return attendanceFetch<AttendanceRecord>("/api/attendance", {
    method: "POST",
    body: form,
  });
}