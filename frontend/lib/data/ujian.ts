import type { Course, Exam, ExamQuestion, ExamResult, User } from "@/lib/types";

/**
 * Data LMS contoh untuk mode mock. Dibiarkan kosong agar template dimulai
 * dari nol; guru membuat mapel/ujian lewat UI, lalu data tersimpan di memori
 * atau backend saat NEXT_PUBLIC_DATA_MODE=api/auto.
 */
export const MOCK_STUDENT_PASSWORD = "siswa123";

export const studentSeed: User[] = [
  { id: "u1", name: "Siswa Demo", username: "siswa", kelas: "Kelas VII-A", role: "siswa" },
];

export const courseSeed: Course[] = [];
export const examSeed: Exam[] = [];
export const examQuestions: Record<string, ExamQuestion[]> = {};
export const correctOptions: Record<string, string | string[]> = {};
export const resultSeed: ExamResult | null = null;
