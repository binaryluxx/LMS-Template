export type PublishStatus = "DRAFT" | "PUBLISHED";

export type AchievementLevel = "KABUPATEN" | "PROVINSI" | "NASIONAL" | "INTERNASIONAL";

export interface News {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  imageUrl: string;
  images?: string[];
  category: string;
  status: PublishStatus;
  metaTitle: string;
  metaDesc: string;
  createdAt: string;
  updatedAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  slug: string;
  description: string;
  studentName: string;
  level: AchievementLevel;
  date: string;
  imageUrl: string;
  images?: string[];
  status: PublishStatus;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  eventDate: string;
  imageUrl: string;
  images?: string[];
  albumUrl?: string;
  status: PublishStatus;
  createdAt: string;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  prevCursor: string | null;
  total: number;
}

export interface ListParams {
  search?: string;
  category?: string;
  level?: AchievementLevel | string;
  year?: string;
  cursor?: string;
  limit?: number;
}

export type ListModule = "berita" | "prestasi" | "galeri";

export type AttendanceStatus = "HADIR" | "TERLAMBAT" | "IZIN" | "SAKIT" | "TUGAS_LUAR";

export interface Teacher {
  id: string;
  name: string;
  nip: string;
  username: string;
  mapelUtama?: string | null;
}

export type ScheduleKind = "PELAJARAN" | "OUTCLASS" | "EKSKUL" | "PENDAMPINGAN";

export interface TeacherScheduleEntry {
  id: string;
  kind: ScheduleKind;
  day: string | null;
  jamKe: number | null;
  startTime: string | null;
  endTime: string | null;
  kelas: string;
  mapel: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy: number;
  capturedAt: string;
}

export interface AttendanceRecord {
  id: string;
  teacherId: string;
  teacherName: string;
  mapel: string;
  kelas: string;
  session: string;
  status: AttendanceStatus;
  materi: string;
  photoUrl: string;
  geo: GeoPoint;
  serverTime: string;
  verified: boolean;
}

/* ------------------------------ Ujian (LMS) ------------------------------ */

export type QuestionType = "PG" | "ESSAY";
export type ExamSessionStatus = "ACTIVE" | "SUBMITTED" | "EXPIRED" | "LOCKED";
export type ResultStatus = "PENDING_ESSAY" | "GRADED";

export interface User {
  id: string;
  name: string;
  username: string;
  kelas: string;
  role: string;
}

export interface Course {
  id: string;
  name: string;
  teacherId: string;
  teacherName: string;
  description: string;
  thumbnailUrl: string;
  status: PublishStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ExamOption {
  id: string;
  text: string;
  imageUrl?: string | null;
  order: number;
  isCorrect?: boolean;
}

export interface ExamQuestion {
  id: string;
  type: QuestionType;
  text: string;
  imageUrl?: string | null;
  multipleCorrect?: boolean;
  score: number;
  order: number;
  options: ExamOption[];
}

export interface Exam {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  durationMinutes: number;
  startAt: string;
  endAt: string;
  weight: number;
  status: PublishStatus;
  questionCount: number;
  studentStatus?: ExamSessionStatus | null;
  hasPassword?: boolean;
  password?: string | null;
  courseName?: string;
  questions?: ExamQuestion[];
}

export interface ExamSession {
  id: string;
  examId: string;
  status: ExamSessionStatus;
  startedAt: string;
  endsAt: string;
  submittedAt: string | null;
}

export interface ExamPayload {
  session: ExamSession;
  exam: { id: string; title: string; courseId: string };
  serverTime: string;
  endsAt: string;
  violations?: number;
  questions: ExamQuestion[];
  answers: { questionId: string; optionId: string | null; optionIds?: string[] | null; answerText: string | null }[];
  submitted?: boolean;
  result?: ExamResult;
}

export interface ExamResult {
  id: string;
  sessionId: string;
  examId: string;
  courseId: string;
  pgScore: number;
  essayScore: number;
  totalScore: number;
  maxScore: number;
  status: ResultStatus;
  gradedAt: string | null;
  createdAt: string;
  examTitle?: string;
  courseName?: string;
  courseThumbnailUrl?: string;
  studentName?: string;
  username?: string;
  kelas?: string;
  nis?: string | null;
  sessionStatus?: ExamSessionStatus;
}

export interface StudentAdminItem {
  id: string;
  name: string;
  username: string;
  kelas: string;
  role: string;
  nis?: string | null;
  nisn?: string | null;
  createdAt: string;
}