import { apiBase } from "@/lib/admin-api";
import { clearSession as clearTeacherSession } from "@/lib/absensi-session";
import { AttendanceError, loginTeacher } from "@/lib/absensi";
import type {
  Course,
  Exam,
  ExamOption,
  ExamPayload,
  ExamQuestion,
  ExamResult,
  ExamSession,
  StudentAdminItem,
  User,
} from "@/lib/types";
import { getSession, setSession, clearSession, getDeviceId } from "@/lib/ujian-session";
import { teacherSeed } from "@/lib/data/teachers";
import {
  MOCK_STUDENT_PASSWORD,
  correctOptions,
  courseSeed,
  examQuestions,
  examSeed,
  studentSeed,
} from "@/lib/data/ujian";

/**
 * Adapter data ujian, mengikuti mode NEXT_PUBLIC_DATA_MODE:
 * - "mock": data contoh tanpa backend.
 * - "api" : wajib backend; error ditampilkan apa adanya.
 * - "auto": mencoba backend; jatuh ke mock bila tak terjangkau.
 */

const DATA_MODE = (process.env.NEXT_PUBLIC_DATA_MODE ?? "mock") as "mock" | "api" | "auto";

export class UjianError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "UjianError";
    this.status = status;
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
    "[ujian] API tak terjangkau (" +
      (reason instanceof Error ? reason.message : String(reason)) +
      "). Memakai data contoh.",
  );
}

/**
 * Kesalahan API nyata (HTTP 4xx/5xx dari server) SELALU diteruskan sebagai
 * UjianError — hanya kegagalan jaringan (fetch tidak bisa terhubung) yang
 * diizinkan jatuh ke data contoh. Tanpa ini, cookie kedaluwarsa (401) atau
 * RBAC (403) diam-diam mengubah aplikasi ke mode mock dan halaman tampak kosong.
 */
function handleApiError(err: unknown): void {
  if (err instanceof UjianError) throw err;
  if (DATA_MODE === "api") throw err;
  markUnavailable(err);
}

async function ujianFetch<T>(path: string, init?: RequestInit): Promise<T> {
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
    throw new UjianError(message, res.status);
  }
  return res.json() as Promise<T>;
}

/* ============================== Login / Logout ============================== */

function mockLoginStudent(username: string, password: string): User {
  const user = studentSeed.find((u) => u.username === username.trim().toLowerCase());
  if (!user || password !== MOCK_STUDENT_PASSWORD) {
    throw new UjianError("Username atau password salah.");
  }
  return user;
}

export async function loginStudent(username: string, password: string): Promise<User> {
  if (shouldTryApi()) {
    try {
      const attempt = () =>
        ujianFetch<User>("/api/students/login", {
          method: "POST",
          body: JSON.stringify({ username, password }),
        });
      let user: User;
      try {
        user = await attempt();
      } catch (err) {
        // Gangguan jaringan sesaat (Wi-Fi sekolah) jangan langsung tampil
        // sebagai "Gagal terhubung": ulangi sekali setelah jeda pendek.
        if (err instanceof UjianError) throw err;
        await sleep(1000);
        user = await attempt();
      }
      clearTeacherSession();
      setSession(user);
      return user;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(420);
  const user = mockLoginStudent(username, password);
  clearTeacherSession();
  setSession(user);
  return user;
}

/** Login Guru — SSO langsung ke akun guru modul Absensi (tabel teachers). */
export async function loginGuru(username: string, password: string) {
  try {
    return await loginTeacher(username, password);
  } catch (err) {
    // AttendanceError bukan UjianError; tanpa dipetakan, password guru yang
    // salah tampil sebagai "Gagal terhubung ke layanan ujian."
    if (err instanceof AttendanceError) throw new UjianError(err.message);
    throw err;
  }
}

export async function logoutStudent(): Promise<void> {
  if (shouldTryApi()) {
    try {
      await ujianFetch<{ ok: boolean }>("/api/students/logout", { method: "POST" });
    } catch {
      // tetap berhenti lokal
    }
  }
  clearSession();
}

/** Ubah password siswa yang sedang login (password lama diverifikasi server). */
export async function changeStudentPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  if (!shouldTryApi()) {
    throw new UjianError("Ubah password hanya tersedia saat terhubung ke server.");
  }
  await ujianFetch<{ ok: boolean }>("/api/students/password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

/** Status sesi siswa saat ini: objek User bila login siswa, selain itu null. */
export function currentStudent(): User | null {
  return getSession();
}

/* ============================== Mapel (courses) ============================== */

export interface TeacherOption {
  id: string;
  name: string;
}

/** Daftar guru untuk dropdown pengampu mapel di konsol admin. */
export async function listTeacherOptions(): Promise<TeacherOption[]> {
  if (shouldTryApi()) {
    try {
      const res = await ujianFetch<{ items: TeacherOption[] }>("/api/teachers");
      return res.items;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(150);
  return teacherSeed.map((t) => ({ id: t.id, name: t.name }));
}

export async function listCourses(): Promise<Course[]> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Course[]>("/api/courses");
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(300);
  return [...courseSeed];
}

export async function getCourse(id: string): Promise<Course | null> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Course>(`/api/courses/${id}`);
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(200);
  return courseSeed.find((c) => c.id === id) ?? null;
}

export async function createCourse(input: {
  name: string;
  description: string;
  thumbnailUrl: string;
  status?: string;
  teacherId?: string;
}): Promise<Course> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Course>("/api/courses", {
        method: "POST",
        body: JSON.stringify(input),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const newCourse: Course = {
    id: `c${Date.now()}`,
    name: input.name,
    teacherId: input.teacherId ?? "t1",
    teacherName: "Guru Pengampu",
    description: input.description,
    thumbnailUrl: input.thumbnailUrl,
    status: (input.status as Course["status"]) ?? "DRAFT",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  courseSeed.push(newCourse);
  return newCourse;
}

export async function updateCourse(
  id: string,
  input: Partial<{ name: string; description: string; thumbnailUrl: string; status: Course["status"] }>,
): Promise<Course> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Course>(`/api/courses/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const idx = courseSeed.findIndex((c) => c.id === id);
  if (idx < 0) throw new UjianError("Mapel tidak ditemukan");
  courseSeed[idx] = { ...courseSeed[idx], ...input, updatedAt: new Date().toISOString() };
  return courseSeed[idx];
}

export async function deleteCourse(id: string): Promise<void> {
  if (shouldTryApi()) {
    try {
      await ujianFetch<{ ok: boolean }>(`/api/courses/${id}`, { method: "DELETE" });
      return;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const idx = courseSeed.findIndex((c) => c.id === id);
  if (idx >= 0) courseSeed.splice(idx, 1);
}

/* ============================== Ujian (exams) ============================== */

export async function listExams(courseId: string): Promise<Exam[]> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Exam[]>(`/api/courses/${courseId}/exams`);
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(300);
  return examSeed.filter((e) => e.courseId === courseId).map((e) => ({
    ...e,
    hasPassword: Boolean((e as Partial<Exam>).password),
  }));
}

export async function getExam(id: string): Promise<Exam | null> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Exam>(`/api/exams/${id}`);
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(200);
  const exam = examSeed.find((e) => e.id === id);
  if (!exam) throw new UjianError("Ujian tidak ditemukan", 404);
  return {
    ...exam,
    hasPassword: Boolean((exam as Partial<Exam>).password),
    password: (exam as Partial<Exam>).password ?? null,
    questions: examQuestions[id] ?? [],
  };
}

export async function createExam(input: {
  courseId: string;
  title: string;
  description?: string;
  durationMinutes: number;
  startAt: string;
  endAt: string;
  weight?: number;
  status?: string;
  password?: string;
}): Promise<Exam> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Exam>("/api/exams", { method: "POST", body: JSON.stringify(input) });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const newExam: Exam = {
    id: `e${Date.now()}`,
    courseId: input.courseId,
    title: input.title,
    description: input.description ?? null,
    durationMinutes: input.durationMinutes,
    startAt: input.startAt,
    endAt: input.endAt,
    weight: input.weight ?? 100,
    status: (input.status as Exam["status"]) ?? "DRAFT",
    questionCount: 0,
    hasPassword: Boolean(input.password?.trim()),
    password: input.password?.trim() || null,
  };
  examSeed.push(newExam);
  examQuestions[newExam.id] = [];
  return newExam;
}

export async function updateExam(
  id: string,
  input: Partial<{
    title: string;
    description: string;
    durationMinutes: number;
    startAt: string;
    endAt: string;
    weight: number;
    status: string;
    password: string;
  }>,
): Promise<Exam> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<Exam>(`/api/exams/${id}`, { method: "PUT", body: JSON.stringify(input) });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const idx = examSeed.findIndex((e) => e.id === id);
  if (idx < 0) throw new UjianError("Ujian tidak ditemukan");
  examSeed[idx] = {
    ...examSeed[idx],
    ...input,
    hasPassword: input.password != null ? Boolean(input.password.trim()) : examSeed[idx].hasPassword,
    password: input.password != null ? input.password.trim() || null : examSeed[idx].password ?? null,
  } as Exam;
  return examSeed[idx];
}

export async function deleteExam(id: string): Promise<void> {
  if (shouldTryApi()) {
    try {
      await ujianFetch<{ ok: boolean }>(`/api/exams/${id}`, { method: "DELETE" });
      return;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const idx = examSeed.findIndex((e) => e.id === id);
  if (idx >= 0) examSeed.splice(idx, 1);
  delete examQuestions[id];
}

/* ============================== Soal (questions) ============================== */

export async function createQuestion(
  examId: string,
  input: {
    type: "PG" | "ESSAY";
    text: string;
    imageUrl?: string | null;
    multipleCorrect?: boolean;
    score?: number;
    order?: number;
    options?: { text: string; imageUrl?: string | null; isCorrect?: boolean; order?: number }[];
  },
): Promise<ExamQuestion> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamQuestion>(`/api/exams/${examId}/questions`, {
        method: "POST",
        body: JSON.stringify(input),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const q: ExamQuestion = {
    id: `q${Date.now()}`,
    type: input.type,
    text: input.text,
    imageUrl: input.imageUrl ?? null,
    multipleCorrect: input.multipleCorrect ?? false,
    score: input.score ?? 1,
    order: input.order ?? (examQuestions[examId]?.length ?? 0),
    options: (input.options ?? []).map((o, i) => ({
      id: `o${Date.now()}${i}`,
      text: o.text,
      imageUrl: o.imageUrl ?? null,
      order: o.order ?? i,
      isCorrect: o.isCorrect,
    })),
  };
  if (!examQuestions[examId]) examQuestions[examId] = [];
  examQuestions[examId].push(q);
  return q;
}

export async function updateQuestion(
  id: string,
  input: Partial<{
    type: "PG" | "ESSAY";
    text: string;
    imageUrl?: string | null;
    multipleCorrect?: boolean;
    score: number;
    order: number;
    options?: { text: string; imageUrl?: string | null; isCorrect?: boolean; order?: number }[];
  }>,
): Promise<ExamQuestion> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamQuestion>(`/api/questions/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  for (const examId of Object.keys(examQuestions)) {
    const idx = examQuestions[examId].findIndex((q) => q.id === id);
    if (idx >= 0) {
      const existing = examQuestions[examId][idx];
      examQuestions[examId][idx] = {
        ...existing,
        type: input.type ?? existing.type,
        text: input.text ?? existing.text,
        imageUrl: input.imageUrl !== undefined ? input.imageUrl : existing.imageUrl ?? null,
        multipleCorrect: input.multipleCorrect ?? existing.multipleCorrect ?? false,
        score: input.score ?? existing.score,
        order: input.order ?? existing.order,
        options:
          input.options !== undefined
            ? input.options.map((o, i) => ({
                id: `o${Date.now()}${i}`,
                text: o.text,
                imageUrl: o.imageUrl ?? null,
                order: o.order ?? i,
                isCorrect: o.isCorrect,
              }))
            : existing.options,
      };
      return examQuestions[examId][idx];
    }
  }
  throw new UjianError("Soal tidak ditemukan");
}

export async function deleteQuestion(id: string): Promise<void> {
  if (shouldTryApi()) {
    try {
      await ujianFetch<{ ok: boolean }>(`/api/questions/${id}`, { method: "DELETE" });
      return;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  for (const examId of Object.keys(examQuestions)) {
    const idx = examQuestions[examId].findIndex((q) => q.id === id);
    if (idx >= 0) examQuestions[examId].splice(idx, 1);
  }
}

/* ============================== Sesi & pengerjaan (mock store) ============================== */

interface MockStoredSession {
  session: ExamSession & { studentId: string; deviceId: string };
  answers: { questionId: string; optionId: string | null; optionIds: string[] | null; answerText: string | null }[];
  result?: ExamResult;
  violations?: number;
}

const MOCK_SESSIONS_KEY = "ujian_mock_sessions";

function loadMockSessions(): MockStoredSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(MOCK_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as MockStoredSession[]) : [];
  } catch {
    return [];
  }
}

function saveMockSessions(list: MockStoredSession[]): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(MOCK_SESSIONS_KEY, JSON.stringify(list));
}

export async function startExam(examId: string, password?: string): Promise<ExamPayload> {
  const student = getSession();
  if (!student) throw new UjianError("Silakan login sebagai siswa terlebih dahulu.", 401);
  const deviceId = getDeviceId();

  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamPayload>(`/api/exams/${examId}/start`, {
        method: "POST",
        body: JSON.stringify({ deviceId, password }),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(350);

  const exam = examSeed.find((e) => e.id === examId);
  if (!exam) throw new UjianError("Ujian tidak ditemukan", 404);
  const now = new Date();
  if (new Date(exam.startAt) > now) throw new UjianError("Ujian belum dimulai", 409);
  if (new Date(exam.endAt) < now) throw new UjianError("Ujian sudah berakhir", 409);

  const examPassword = (exam as Partial<Exam>).password;
  if (examPassword && password?.trim() !== examPassword) {
    throw new UjianError("Kode akses ujian salah.", 403);
  }

  const sessions = loadMockSessions();
  const prior = sessions.find(
    (s) => s.session.examId === examId && s.session.studentId === student.id && s.session.status !== "ACTIVE",
  );
  if (prior) throw new UjianError("Anda sudah pernah mengerjakan ujian ini.", 409);

  const stored = sessions.find((s) => s.session.examId === examId && s.session.studentId === student.id);

  if (stored) {
    if (stored.session.status !== "ACTIVE") {
      return {
        session: stored.session,
        exam: { id: exam.id, title: exam.title, courseId: exam.courseId },
        serverTime: now.toISOString(),
        endsAt: stored.session.endsAt,
        questions: (examQuestions[examId] ?? []).map(stripCorrect),
        answers: stored.answers,
        submitted: true,
        result: stored.result,
      };
    }
    if (stored.session.deviceId !== deviceId) {
      throw new UjianError("Sesi ujian sudah aktif di perangkat lain.", 409);
    }
    if (new Date(stored.session.endsAt) < now) {
      stored.session.status = "EXPIRED";
      saveMockSessions(sessions);
      throw new UjianError("Waktu pengerjaan sudah habis", 409);
    }
    return {
      session: stored.session,
      exam: { id: exam.id, title: exam.title, courseId: exam.courseId },
      serverTime: now.toISOString(),
      endsAt: stored.session.endsAt,
      questions: (examQuestions[examId] ?? []).map(stripCorrect),
      answers: stored.answers,
    };
  }

  const endsAt = new Date(now.getTime() + exam.durationMinutes * 60_000).toISOString();
  const newSession: ExamSession & { studentId: string; deviceId: string } = {
    id: `s${Date.now()}`,
    examId,
    status: "ACTIVE",
    startedAt: now.toISOString(),
    endsAt,
    submittedAt: null,
    studentId: student.id,
    deviceId,
  };
  sessions.push({
    session: newSession,
    answers: [],
  });
  saveMockSessions(sessions);

  return {
    session: newSession,
    exam: { id: exam.id, title: exam.title, courseId: exam.courseId },
    serverTime: now.toISOString(),
    endsAt,
    questions: (examQuestions[examId] ?? []).map(stripCorrect),
    answers: [],
  };
}

function stripCorrect(q: ExamQuestion): ExamQuestion {
  return {
    ...q,
    options: q.options.map((o) => ({ id: o.id, text: o.text, order: o.order })),
  };
}

export async function getSessionPayload(sessionId: string): Promise<ExamPayload> {
  const student = getSession();
  if (!student) throw new UjianError("Silakan login sebagai siswa terlebih dahulu.", 401);

  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamPayload>(`/api/exams/sessions/${sessionId}`);
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const stored = loadMockSessions().find((s) => s.session.id === sessionId);
  if (!stored) throw new UjianError("Sesi tidak ditemukan", 404);
  const exam = examSeed.find((e) => e.id === stored.session.examId)!;
  return {
    session: stored.session,
    exam: { id: exam.id, title: exam.title, courseId: exam.courseId },
    serverTime: new Date().toISOString(),
    endsAt: stored.session.endsAt,
    violations: stored.violations ?? 0,
    questions: (examQuestions[stored.session.examId] ?? []).map(stripCorrect),
    answers: stored.answers,
    submitted: stored.session.status !== "ACTIVE",
    result: stored.result,
  };
}

export async function saveAnswer(
  sessionId: string,
  questionId: string,
  input: { optionId?: string | null; optionIds?: string[] | null; answerText?: string | null },
): Promise<void> {
  if (shouldTryApi()) {
    try {
      await ujianFetch<{ ok: boolean }>(`/api/exams/sessions/${sessionId}/answers`, {
        method: "POST",
        body: JSON.stringify({ questionId, ...input }),
      });
      return;
    } catch (err) {
      handleApiError(err);
    }
  }
  const sessions = loadMockSessions();
  const stored = sessions.find((s) => s.session.id === sessionId);
  if (!stored) throw new UjianError("Sesi tidak ditemukan", 404);
  const idx = stored.answers.findIndex((a) => a.questionId === questionId);
  const answer = {
    questionId,
    optionId: input.optionId ?? null,
    optionIds: input.optionIds ?? null,
    answerText: input.answerText ?? null,
  };
  if (idx >= 0) stored.answers[idx] = answer;
  else stored.answers.push(answer);
  saveMockSessions(sessions);
}

export async function submitExam(sessionId: string): Promise<ExamResult> {
  const student = getSession();
  if (!student) throw new UjianError("Silakan login sebagai siswa terlebih dahulu.", 401);

  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamResult>(`/api/exams/sessions/${sessionId}/submit`, {
        method: "POST",
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(400);
  const sessions = loadMockSessions();
  const stored = sessions.find((s) => s.session.id === sessionId);
  if (!stored) throw new UjianError("Sesi tidak ditemukan", 404);

  const now = new Date();
  const expired = now > new Date(stored.session.endsAt);
  stored.session.status = expired ? "EXPIRED" : "SUBMITTED";
  stored.session.submittedAt = now.toISOString();

  const qs = examQuestions[stored.session.examId] ?? [];
  let pgScore = 0;
  let maxScore = 0;
  let hasEssay = false;
  for (const q of qs) {
    maxScore += q.score;
    if (q.type === "ESSAY") {
      hasEssay = true;
      continue;
    }
    const answer = stored.answers.find((a) => a.questionId === q.id);
    const correct = correctOptions[q.id];
    let isCorrect = false;
    if (Array.isArray(correct)) {
      const picked = (Array.isArray(answer?.optionIds) ? [...new Set(answer.optionIds)] : []).sort();
      const keys = [...new Set(correct)].sort();
      isCorrect = picked.length > 0 && picked.length === keys.length && picked.every((v, i) => v === keys[i]);
    } else {
      isCorrect = Boolean(answer?.optionId && answer.optionId === correct);
    }
    if (isCorrect) {
      pgScore += q.score;
    }
  }

  const result: ExamResult = {
    id: `r${Date.now()}`,
    sessionId,
    examId: stored.session.examId,
    courseId: examSeed.find((e) => e.id === stored.session.examId)?.courseId ?? "",
    pgScore,
    essayScore: 0,
    totalScore: pgScore,
    maxScore,
    status: hasEssay ? "PENDING_ESSAY" : "GRADED",
    gradedAt: hasEssay ? null : now.toISOString(),
    createdAt: now.toISOString(),
  };
  stored.result = result;
  saveMockSessions(sessions);
  return result;
}

export async function heartbeatSession(
  sessionId: string,
): Promise<{
  expired: boolean;
  serverTime: string;
  endsAt?: string;
  violations?: number;
  locked?: boolean;
}> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<{
        expired: boolean;
        serverTime: string;
        endsAt?: string;
        violations?: number;
        locked?: boolean;
      }>(`/api/exams/sessions/${sessionId}/heartbeat`, { method: "POST" });
    } catch (err) {
      handleApiError(err);
    }
  }
  const stored = loadMockSessions().find((s) => s.session.id === sessionId);
  const now = new Date().toISOString();
  if (stored) {
    return {
      expired: stored.session.status !== "ACTIVE",
      serverTime: now,
      endsAt: stored.session.endsAt,
      violations: stored.violations ?? 0,
      locked: false,
    };
  }
  return { expired: true, serverTime: now };
}

/** Laporkan pelanggaran ke server; server yang menghitung dan mengunci. */
export async function reportViolation(
  sessionId: string,
): Promise<{ violations: number; locked: boolean }> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<{ violations: number; locked: boolean }>(
        `/api/exams/sessions/${sessionId}/violation`,
        { method: "POST" },
      );
    } catch (err) {
      handleApiError(err);
    }
  }
  const sessions = loadMockSessions();
  const stored = sessions.find((s) => s.session.id === sessionId);
  if (!stored) return { violations: 0, locked: true };
  const violations = (stored.violations ?? 0) + 1;
  stored.violations = violations;
  saveMockSessions(sessions);
  return { violations, locked: violations >= 3 };
}

/* ============================== Hasil siswa ============================== */

export async function getMyResults(): Promise<ExamResult[]> {
  if (!getSession()) return [];

  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamResult[]>("/api/students/me/results");
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(300);
  const results: ExamResult[] = [];
  const sessions = loadMockSessions();
  for (const s of sessions) {
    if (s.result) results.push(s.result);
  }
  return results;
}

/* ============================== Guru / Admin: hasil & koreksi ============================== */

export async function getExamResults(examId: string): Promise<ExamResult[]> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamResult[]>(`/api/exams/${examId}/results`);
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(300);
  const all = loadMockSessions()
    .map((s) => s.result)
    .filter((r): r is ExamResult => Boolean(r));
  return all.filter((r) => r.examId === examId);
}

export type ExamResultSort = "absen" | "tertinggi" | "terendah" | "nama";

/** Unduh hasil satu ujian sebagai XLSX; satu sheet per kelas. */
export async function downloadExamResultsXlsx(
  examId: string,
  options: { kelas?: string; sort: ExamResultSort },
): Promise<void> {
  if (!shouldTryApi()) {
    throw new UjianError("Unduh XLSX hanya tersedia saat backend aktif.", 400);
  }
  const url = new URL(apiBase() + `/api/exams/${examId}/results/export`);
  if (options.kelas) url.searchParams.set("kelas", options.kelas);
  url.searchParams.set("sort", options.sort);

  const res = await fetch(url.toString(), { credentials: "include" });
  if (!res.ok) {
    let message = `Terjadi kesalahan (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // body bukan JSON
    }
    throw new UjianError(message, res.status);
  }

  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1];
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename ?? `nilai-ujian-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export interface GradableAnswer {
  questionId: string;
  type: "PG" | "ESSAY";
  text: string;
  imageUrl?: string | null;
  multipleCorrect?: boolean;
  score: number;
  answerText: string | null;
  optionId: string | null;
  optionIds?: string[] | null;
  gradedScore: number | null;
  correctOptionId: string | null;
  correctOptionIds?: string[] | null;
  options: ExamOption[];
}

export async function getExamResultAnswers(examId: string, resultId: string): Promise<GradableAnswer[]> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<GradableAnswer[]>(`/api/exams/${examId}/results/${resultId}/answers`);
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const qs = examQuestions[examId] ?? [];
  return qs.map((q) => ({
    questionId: q.id,
    type: q.type,
    text: q.text,
    imageUrl: q.imageUrl ?? null,
    multipleCorrect: q.multipleCorrect ?? false,
    score: q.score,
    answerText: null,
    optionId: null,
    optionIds: null,
    gradedScore: null,
    correctOptionId: Array.isArray(correctOptions[q.id]) ? null : (correctOptions[q.id] as string | undefined) ?? null,
    correctOptionIds: Array.isArray(correctOptions[q.id]) ? (correctOptions[q.id] as string[]) : null,
    options: q.options,
  }));
}

export async function gradeEssay(
  resultId: string,
  grades: { questionId: string; score: number }[],
): Promise<ExamResult> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<ExamResult>(`/api/results/${resultId}/essay`, {
        method: "PUT",
        body: JSON.stringify({ grades }),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(300);
  throw new UjianError("Koreksi essay hanya tersedia saat backend aktif.", 400);
}

/* ============================== Admin: kelola siswa ============================== */

export async function listStudents(): Promise<StudentAdminItem[]> {
  if (shouldTryApi()) {
    try {
      const res = await ujianFetch<{ items: StudentAdminItem[] }>("/api/admin/students");
      return res.items;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  return studentSeed.map((u) => ({
    id: u.id,
    name: u.name,
    username: u.username,
    kelas: u.kelas,
    role: u.role,
    createdAt: new Date().toISOString(),
  }));
}

export async function createStudent(input: {
  name: string;
  username: string;
  password?: string;
  kelas: string;
}): Promise<StudentAdminItem> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<StudentAdminItem>("/api/admin/students", {
        method: "POST",
        body: JSON.stringify(input),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const newStudent: StudentAdminItem = {
    id: `u${Date.now()}`,
    name: input.name,
    username: input.username,
    kelas: input.kelas,
    role: "siswa",
    createdAt: new Date().toISOString(),
  };
  studentSeed.push(newStudent);
  return newStudent;
}

export async function updateStudent(
  id: string,
  input: Partial<{ name: string; username: string; password: string; kelas: string }>,
): Promise<StudentAdminItem> {
  if (shouldTryApi()) {
    try {
      return await ujianFetch<StudentAdminItem>(`/api/admin/students/${id}`, {
        method: "PUT",
        body: JSON.stringify(input),
      });
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const idx = studentSeed.findIndex((u) => u.id === id);
  if (idx < 0) throw new UjianError("Siswa tidak ditemukan");
  studentSeed[idx] = { ...studentSeed[idx], ...input } as User;
  return {
    id: studentSeed[idx].id,
    name: studentSeed[idx].name,
    username: studentSeed[idx].username,
    kelas: studentSeed[idx].kelas,
    role: studentSeed[idx].role,
    createdAt: new Date().toISOString(),
  };
}

export async function deleteStudent(id: string): Promise<void> {
  if (shouldTryApi()) {
    try {
      await ujianFetch<{ ok: boolean }>(`/api/admin/students/${id}`, { method: "DELETE" });
      return;
    } catch (err) {
      handleApiError(err);
    }
  }
  await sleep(250);
  const idx = studentSeed.findIndex((u) => u.id === id);
  if (idx >= 0) studentSeed.splice(idx, 1);
}
