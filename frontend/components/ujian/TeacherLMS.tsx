"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, DownloadSimple, ListChecks, ShieldCheck, SignOut, SpinnerGap, WarningCircle } from "@/components/icons";
import {
  Plus,
  PencilSimple,
  Trash,
  CloudArrowUp,
  BookOpenText,
  Users,
  NotePencil,
  ListChecks as ListChecksIcon,
  CheckCircle,
  Hourglass,
  Eye,
  X,
  ImageSquare,
} from "@phosphor-icons/react";
import { getSession as getTeacherSession, clearSession as clearTeacherSession } from "@/lib/absensi-session";
import { apiMe, apiUploadImage } from "@/lib/admin-api";
import {
  createCourse,
  createExam,
  createQuestion,
  deleteCourse,
  deleteExam,
  deleteQuestion,
  downloadExamResultsXlsx,
  getExam,
  getExamResultAnswers,
  getExamResults,
  gradeEssay,
  listCourses,
  listExams,
  listTeacherOptions,
  updateCourse,
  updateExam,
  updateQuestion,
  UjianError,
  type ExamResultSort,
  type GradableAnswer,
  type TeacherOption,
} from "@/lib/ujian";
import type { Course, Exam, ExamResult, PublishStatus, QuestionType } from "@/lib/types";
import { siteConfig } from "@/lib/site";
import { BrandMark } from "@/components/BrandMark";

type Actor = "teacher" | "admin";
type View =
  | { type: "courses" }
  | { type: "course"; course: Course }
  | { type: "exam"; course: Course; exam: Exam };

const DRAFT_STATUS: PublishStatus[] = ["DRAFT", "PUBLISHED"];

const DEFAULT_START_ISO = new Date(Date.now() - 3600_000).toISOString();
const DEFAULT_END_ISO = new Date(Date.now() + 24 * 3600_000).toISOString();

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(v: string): string {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function TeacherLMS({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const [actor, setActor] = useState<Actor | null>(null);
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const [teacherName, setTeacherName] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const [courses, setCourses] = useState<Course[]>([]);
  const [view, setView] = useState<View>({ type: "courses" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      const t = getTeacherSession();
      if (t) {
        setTeacherName(t.name);
        setTeacherId(t.id);
        setActor("teacher");
        setChecking(false);
        return;
      }
      void apiMe()
        .then(() => {
          setActor("admin");
          setChecking(false);
        })
        .catch(() => router.replace("/ujian"));
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  const loadCourses = useCallback(async () => {
    try {
      const items = await listCourses();
      setCourses(items);
    } catch (err) {
      setError(err instanceof UjianError ? err.message : "Gagal memuat mapel.");
    }
  }, []);

  useEffect(() => {
    if (!actor) return;
    const handle = setTimeout(() => {
      void loadCourses();
    }, 0);
    return () => clearTimeout(handle);
  }, [actor, loadCourses]);

  const handleCourseUpdated = useCallback((course: Course) => {
    setCourses((prev) => prev.map((c) => (c.id === course.id ? course : c)));
    setView({ type: "course", course });
  }, []);

  const handleExamUpdated = useCallback((exam: Exam) => {
    setView((prev) => (prev.type === "exam" ? { ...prev, exam } : prev));
  }, []);

  const handleError = useCallback(
    (msg: string, status?: number) => {
      if (status === 401) {
        clearTeacherSession();
        router.replace("/ujian/login/guru");
        return;
      }
      setError(msg);
    },
    [router],
  );

  const handleLogout = async () => {
    clearTeacherSession();
    router.replace("/ujian");
  };

  if (checking) {
    return (
      <section className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <SpinnerGap size={28} weight="bold" className="animate-spin text-primary-600" />
          <span className="text-sm font-medium">Memeriksa sesi...</span>
        </div>
      </section>
    );
  }

  if (!actor) return null;

  return (
    <div className={embedded ? "flex flex-col" : "min-h-[100dvh] bg-slate-100 pb-12"}>
      {!embedded && (
        <header className="border-b border-slate-200 bg-white">
        <div className="container flex flex-col gap-3 py-4 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Kembali ke beranda utama">
              <BrandMark className="h-10 w-10 text-xs sm:h-11 sm:w-11" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-display text-sm font-bold text-primary-900 sm:text-[0.95rem]">{siteConfig.shortName}</span>
                <span className="truncate text-[0.62rem] font-medium uppercase tracking-wide text-slate-400 sm:text-[0.65rem]">{siteConfig.tagline}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-600 transition-all duration-200 hover:border-red-300 hover:text-red-600 active:scale-[0.97] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm sm:font-semibold"
            >
              <SignOut size={16} weight="bold" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
              <ShieldCheck size={16} weight="fill" className="shrink-0 text-leaf-600" />
              <span className="truncate">
                Konsol {actor === "admin" ? "Admin" : "Guru"}:{" "}
                <span className="font-semibold text-primary-900">
                  {actor === "teacher" ? teacherName : "Akses Penuh"}
                </span>
              </span>
            </p>
            <Link href="/ujian/mapel" className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline sm:text-sm">
              <ArrowLeft size={14} weight="bold" /> Dashboard Mapel
            </Link>
          </div>
        </div>
      </header>
      )}

      <main className={embedded ? "flex flex-col gap-6" : "container flex flex-col gap-6 py-6 sm:py-8"}>
        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {view.type === "courses" && (
          <CoursePanel
            actor={actor}
            teacherId={teacherId}
            courses={courses}
            onCoursesChange={setCourses}
            onSelect={(course) => setView({ type: "course", course })}
            onError={handleError}
          />
        )}

        {view.type === "course" && (
          <CourseDetailPanel
            course={view.course}
            onBack={() => setView({ type: "courses" })}
            onSelectExam={(exam) => setView({ type: "exam", course: view.course, exam })}
            onCourseUpdated={handleCourseUpdated}
            onError={handleError}
          />
        )}

        {view.type === "exam" && (
          <ExamDetailPanel
            course={view.course}
            exam={view.exam}
            onBack={() => setView({ type: "course", course: view.course })}
            onExamUpdated={handleExamUpdated}
            onError={handleError}
          />
        )}
      </main>
    </div>
  );
}

/* ============================== Panel Mapel ============================== */

function CoursePanel(props: {
  actor: Actor;
  teacherId: string | null;
  courses: Course[];
  onCoursesChange: (courses: Course[]) => void;
  onSelect: (course: Course) => void;
  onError: (msg: string, status?: number) => void;
}) {
  const { actor, teacherId, courses, onCoursesChange, onSelect, onError } = props;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = async () => {
    try {
      onCoursesChange(await listCourses());
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal memuat mapel.", err instanceof UjianError ? err.status : undefined);
    }
  };

  const handleDelete = async (course: Course) => {
    if (!window.confirm(`Hapus mapel "${course.name}" beserta seluruh ujian dan soalnya?`)) return;
    setBusyId(course.id);
    try {
      await deleteCourse(course.id);
      await refresh();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menghapus mapel.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-primary-900 sm:text-2xl">Manajemen Mata Pelajaran</h1>
          <p className="mt-1 text-sm text-slate-500">
            {actor === "teacher" ? "Mapel yang Anda ampu. Kelola ujian dan soal." : "Semua mapel seluruh guru (akses penuh)."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-4 py-2.5 font-display text-sm font-bold text-primary-900 transition-all duration-200 hover:bg-lime-300 active:scale-[0.98]"
        >
          <Plus size={18} weight="bold" /> Tambah Mapel
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">
          Belum ada mapel.
        </div>
      ) : (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <article key={course.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]">
              <div className="relative h-32 overflow-hidden bg-primary-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={course.thumbnailUrl} alt={course.name} className="h-full w-full object-cover" />
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[0.62rem] font-bold ${
                    course.status === "PUBLISHED" ? "bg-lime-400 text-primary-900" : "bg-slate-700/80 text-white"
                  }`}
                >
                  {course.status}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <h2 className="flex items-center gap-1.5 font-display text-base font-bold text-primary-900">
                  <BookOpenText size={16} weight="fill" className="text-primary-600" />
                  <span className="truncate">{course.name}</span>
                </h2>
                <p className="text-xs text-slate-400">{course.teacherName}</p>
                <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">{course.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelect(course)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary-900 px-3 py-2 text-xs font-bold text-white transition-all duration-200 hover:bg-primary-800"
                  >
                    Kelola Ujian <ArrowRight size={13} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(course);
                      setFormOpen(true);
                    }}
                    title="Edit mapel"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 transition-colors hover:border-primary-400 hover:text-primary-700"
                  >
                    <PencilSimple size={14} weight="bold" />
                  </button>
                  {(actor === "admin" || course.teacherId === teacherId) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(course)}
                      disabled={busyId === course.id}
                      title="Hapus mapel"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 transition-colors hover:border-red-300 hover:text-red-600"
                    >
                      {busyId === course.id ? <SpinnerGap size={14} className="animate-spin" /> : <Trash size={14} weight="bold" />}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <CourseFormModal
          actor={actor}
          teacherId={teacherId}
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await refresh();
          }}
          onError={onError}
        />
      )}
    </div>
  );
}

function CourseFormModal(props: {
  actor?: Actor;
  teacherId?: string | null;
  editing: Course | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onError: (msg: string, status?: number) => void;
}) {
  const { actor = "teacher", teacherId = null, editing, onClose, onSaved, onError } = props;
  const isAdmin = actor === "admin";
  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(editing?.thumbnailUrl ?? "/images/placeholder.png");
  const [status, setStatus] = useState<PublishStatus>(editing?.status ?? "DRAFT");
  const [teacherOptions, setTeacherOptions] = useState<TeacherOption[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAdmin || editing) return;
    let alive = true;
    void listTeacherOptions()
      .then((items) => {
        if (alive) setTeacherOptions(items);
      })
      .catch((err) => onError(err instanceof Error ? err.message : "Gagal memuat daftar guru."));
    return () => {
      alive = false;
    };
  }, [isAdmin, editing, onError]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await apiUploadImage(file);
      setThumbnailUrl(url);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return onError("Nama mapel wajib diisi.");
    setSaving(true);
    try {
      if (editing) {
        await updateCourse(editing.id, { name, description, thumbnailUrl, status });
      } else {
        const ownerId = isAdmin ? selectedTeacherId : teacherId;
        if (!ownerId) {
          return onError(
            isAdmin ? "Pilih guru pengampu mapel." : "Sesi guru tidak ditemukan. Silakan login ulang.",
          );
        }
        await createCourse({ name, description, thumbnailUrl, status, teacherId: ownerId });
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menyimpan mapel.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "Edit Mapel" : "Tambah Mapel"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Nama Mata Pelajaran *">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Deskripsi Singkat">
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        </Field>
        {isAdmin && !editing && (
          <Field label="Guru Pengampu *">
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              required
              className={inputCls}
            >
              <option value="">{teacherOptions.length ? "Pilih guru..." : "Memuat daftar guru..."}</option>
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Gambar Sampul (Thumbnail)">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbnailUrl} alt="Sampul" className="h-14 w-20 rounded-lg object-cover" />
            <input type="text" value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} className={inputCls} />
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-[1.5px] border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-primary-400">
              {uploading ? <SpinnerGap size={14} className="animate-spin" /> : <CloudArrowUp size={14} weight="bold" />}
              Upload
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const picked = e.target.files?.[0]; e.target.value = ""; void handleUpload(picked); }} />
            </label>
          </div>
        </Field>
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)} className={inputCls}>
            {DRAFT_STATUS.map((s) => (
              <option key={s} value={s}>{s === "PUBLISHED" ? "Published (terlihat siswa)" : "Draft"}</option>
            ))}
          </select>
        </Field>
        <FormActions saving={saving} onCancel={onClose} saveLabel="Simpan Mapel" />
      </form>
    </Modal>
  );
}

/* ============================== Panel Ujian per Mapel ============================== */

function CourseDetailPanel(props: {
  course: Course;
  onBack: () => void;
  onSelectExam: (exam: Exam) => void;
  onCourseUpdated: (course: Course) => void;
  onError: (msg: string, status?: number) => void;
}) {
  const { course, onBack, onSelectExam, onCourseUpdated, onError } = props;
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [editCourseOpen, setEditCourseOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setExams(await listExams(course.id));
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal memuat ujian.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setLoading(false);
    }
  }, [course.id, onError]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(handle);
  }, [refresh]);

  const handleDelete = async (exam: Exam) => {
    if (!window.confirm(`Hapus ujian "${exam.title}" beserta seluruh soalnya?`)) return;
    setBusyId(exam.id);
    try {
      await deleteExam(exam.id);
      await refresh();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menghapus ujian.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-500 hover:text-primary-700">
            <ArrowLeft size={16} weight="bold" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-primary-900">{course.name}</h1>
            <p className="text-xs text-slate-400">Guru Pengampu: {course.teacherName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditCourseOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:border-primary-400 hover:text-primary-700"
          >
            <PencilSimple size={14} weight="bold" /> Edit Mapel
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-4 py-2.5 font-display text-sm font-bold text-primary-900 hover:bg-lime-300"
          >
            <Plus size={18} weight="bold" /> Buat Ujian
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : exams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">
          Belum ada ujian. Klik &quot;Buat Ujian&quot; untuk membuat ujian baru di mapel ini.
        </div>
      ) : (
        <div className="grid gap-4">
          {exams.map((exam) => (
            <article key={exam.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-primary-900">{exam.title}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[0.62rem] font-bold ${exam.status === "PUBLISHED" ? "bg-lime-400/20 text-leaf-600" : "bg-slate-100 text-slate-500"}`}>
                    {exam.status}
                  </span>
                </div>
                {exam.description && <p className="mt-1 text-xs text-slate-500">{exam.description}</p>}
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><Clock size={13} weight="fill" className="text-primary-600" /> {exam.durationMinutes} menit</span>
                  <span className="inline-flex items-center gap-1.5"><ListChecks size={13} weight="fill" className="text-primary-600" /> {exam.questionCount} soal</span>
                  <span className="inline-flex items-center gap-1.5"><NotePencil size={13} weight="fill" className="text-primary-600" /> Bobot {exam.weight}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectExam(exam)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-900 px-4 py-2 text-xs font-bold text-white hover:bg-primary-800"
                >
                  Soal & Hasil <ArrowRight size={13} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(exam);
                    setFormOpen(true);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-primary-400 hover:text-primary-700"
                >
                  <PencilSimple size={14} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(exam)}
                  disabled={busyId === exam.id}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-red-300 hover:text-red-600"
                >
                  {busyId === exam.id ? <SpinnerGap size={14} className="animate-spin" /> : <Trash size={14} weight="bold" />}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <ExamFormModal
          courseId={course.id}
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await refresh();
          }}
          onError={onError}
        />
      )}

      {editCourseOpen && (
        <CourseFormModal
          editing={course}
          onClose={() => setEditCourseOpen(false)}
          onSaved={async () => {
            setEditCourseOpen(false);
            onCourseUpdated(await getCourseOrThrow(course.id, onError));
          }}
          onError={onError}
        />
      )}
    </div>
  );
}

async function getCourseOrThrow(id: string, onError: (msg: string) => void): Promise<Course> {
  const { getCourse } = await import("@/lib/ujian");
  const course = await getCourse(id);
  if (!course) {
    onError("Mapel tidak ditemukan.");
    throw new UjianError("Mapel tidak ditemukan", 404);
  }
  return course;
}

function ExamFormModal(props: {
  courseId: string;
  editing: Exam | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onError: (msg: string, status?: number) => void;
}) {
  const { courseId, editing, onClose, onSaved, onError } = props;
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [durationMinutes, setDurationMinutes] = useState(editing?.durationMinutes ?? 30);
  const [startAt, setStartAt] = useState(toLocalInput(editing?.startAt ?? DEFAULT_START_ISO));
  const [endAt, setEndAt] = useState(toLocalInput(editing?.endAt ?? DEFAULT_END_ISO));
  const [weight, setWeight] = useState(editing?.weight ?? 100);
  const [status, setStatus] = useState<PublishStatus>(editing?.status ?? "DRAFT");
  const [password, setPassword] = useState(editing?.password ?? "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return onError("Judul ujian wajib diisi.");
    setSaving(true);
    try {
      const payload = {
        title,
        description: description || undefined,
        durationMinutes: Number(durationMinutes),
        startAt: fromLocalInput(startAt),
        endAt: fromLocalInput(endAt),
        weight: Number(weight),
        status,
        password: password.trim(),
      };
      if (editing) {
        await updateExam(editing.id, payload);
      } else {
        await createExam({ courseId, ...payload });
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menyimpan ujian.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "Edit Ujian" : "Buat Ujian"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Judul Ujian *">
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Deskripsi / Petunjuk">
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Durasi (menit) *">
            <input type="number" min={1} max={600} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} required className={inputCls} />
          </Field>
          <Field label="Bobot Nilai">
            <input type="number" min={0} max={1000} value={weight} onChange={(e) => setWeight(Number(e.target.value))} className={inputCls} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jam Mulai *">
            <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} required className={inputCls} />
          </Field>
          <Field label="Jam Selesai *">
            <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} required className={inputCls} />
          </Field>
        </div>
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value as PublishStatus)} className={inputCls}>
            {DRAFT_STATUS.map((s) => (
              <option key={s} value={s}>{s === "PUBLISHED" ? "Published (bisa dikerjakan siswa)" : "Draft"}</option>
            ))}
          </select>
        </Field>
        <Field label="Kode Akses (opsional)">
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Kosongkan bila siswa boleh langsung masuk"
            autoComplete="off"
                className={`${inputCls} min-w-0 flex-1`}
          />
          <span className="text-xs text-slate-400">
            Siswa wajib memasukkan kode ini sebelum mulai mengerjakan. Berikan kode hanya kepada siswa yang berhak.
          </span>
        </Field>
        <FormActions saving={saving} onCancel={onClose} saveLabel={editing ? "Simpan Ujian" : "Buat Ujian"} />
      </form>
    </Modal>
  );
}

/* ============================== Panel Soal & Hasil ============================== */

function ExamDetailPanel(props: {
  course: Course;
  exam: Exam;
  onBack: () => void;
  onExamUpdated: (exam: Exam) => void;
  onError: (msg: string, status?: number) => void;
}) {
  const { course, exam, onBack, onExamUpdated, onError } = props;
  const [tab, setTab] = useState<"soal" | "hasil">("soal");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-500 hover:text-primary-700">
            <ArrowLeft size={16} weight="bold" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-primary-900">{exam.title}</h1>
            <p className="text-xs text-slate-400">
              {course.name} · {exam.durationMinutes} menit · Bobot {exam.weight}
            </p>
          </div>
        </div>
      </div>

      <div className="inline-flex w-fit gap-1 rounded-xl border border-slate-200 bg-white p-1">
        <TabButton active={tab === "soal"} onClick={() => setTab("soal")} icon={<ListChecksIcon size={15} weight="bold" />} label="Soal" />
        <TabButton active={tab === "hasil"} onClick={() => setTab("hasil")} icon={<Users size={15} weight="bold" />} label="Hasil Siswa" />
      </div>

      {tab === "soal" ? (
        <QuestionPanel exam={exam} onExamUpdated={onExamUpdated} onError={onError} />
      ) : (
        <ResultsPanel exam={exam} onError={onError} />
      )}
    </div>
  );
}

function TabButton(props: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
        props.active ? "bg-primary-900 text-white" : "text-slate-500 hover:text-primary-700"
      }`}
    >
      {props.icon} {props.label}
    </button>
  );
}

function QuestionPanel(props: {
  exam: Exam;
  onExamUpdated: (exam: Exam) => void;
  onError: (msg: string, status?: number) => void;
}) {
  const { exam, onExamUpdated, onError } = props;
  const [questions, setQuestions] = useState<NonNullable<Exam["questions"]>>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NonNullable<Exam["questions"]>[number] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const full = await getExam(exam.id);
      setQuestions(full?.questions ?? []);
      if (full) onExamUpdated(full);
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal memuat soal.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setLoading(false);
    }
  }, [exam.id, onError, onExamUpdated]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(handle);
  }, [refresh]);

  const handleDelete = async (q: NonNullable<Exam["questions"]>[number]) => {
    if (!window.confirm("Hapus soal ini beserta seluruh opsinya?")) return;
    setBusyId(q.id);
    try {
      await deleteQuestion(q.id);
      await refresh();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menghapus soal.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          <span className="font-semibold text-primary-900">{questions.length}</span> soal · Total bobot{" "}
          <span className="font-semibold text-primary-900">{questions.reduce((a, q) => a + q.score, 0)}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-lime-400 px-4 py-2 font-display text-sm font-bold text-primary-900 hover:bg-lime-300"
        >
          <Plus size={16} weight="bold" /> Tambah Soal
        </button>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">
          Belum ada soal. Tambahkan soal Pilihan Ganda atau Essay.
        </div>
      ) : (
        <div className="grid gap-3">
          {questions.map((q, qi) => (
            <article key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-[0.62rem] font-bold text-primary-700">
                      {q.type === "PG" ? "Pilihan Ganda" : "Essay"}
                    </span>
                    {q.type === "PG" && q.multipleCorrect && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.62rem] font-bold text-amber-700">
                        Multi Jawaban
                      </span>
                    )}
                    <span className="text-xs font-semibold text-slate-400">Bobot {q.score}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    {qi + 1}. {q.text}
                  </p>
                  {q.imageUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={q.imageUrl} alt={`Gambar soal ${qi + 1}`} className="mt-3 max-h-44 max-w-full rounded-xl border border-slate-200 object-contain" />
                  )}
                  {q.type === "PG" && (
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {q.options.map((o, oi) => (
                        <li
                          key={o.id}
                          className={`rounded-lg px-3 py-1.5 text-xs ${
                            o.isCorrect ? "bg-leaf-400/15 font-bold text-leaf-600" : "bg-slate-50 text-slate-500"
                          }`}
                        >
                          <span>{String.fromCharCode(65 + oi)}. {o.text}</span> {o.isCorrect && "✓ (kunci)"}
                          {o.imageUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={o.imageUrl} alt={`Gambar opsi ${String.fromCharCode(65 + oi)}`} className="mt-1 max-h-20 max-w-full rounded border border-slate-200 object-contain" />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(q);
                      setFormOpen(true);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-primary-400 hover:text-primary-700"
                  >
                    <PencilSimple size={14} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(q)}
                    disabled={busyId === q.id}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-red-300 hover:text-red-600"
                  >
                    {busyId === q.id ? <SpinnerGap size={14} className="animate-spin" /> : <Trash size={14} weight="bold" />}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && (
        <QuestionFormModal
          examId={exam.id}
          editing={editing}
          onClose={() => setFormOpen(false)}
          onSaved={async () => {
            setFormOpen(false);
            await refresh();
          }}
          onError={onError}
        />
      )}
    </div>
  );
}

function QuestionFormModal(props: {
  examId: string;
  editing: NonNullable<Exam["questions"]>[number] | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onError: (msg: string, status?: number) => void;
}) {
  const { examId, editing, onClose, onSaved, onError } = props;
  const [type, setType] = useState<QuestionType>(editing?.type ?? "PG");
  const [text, setText] = useState(editing?.text ?? "");
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? "");
  const [multipleCorrect, setMultipleCorrect] = useState(Boolean(editing?.multipleCorrect));
  const [score, setScore] = useState(editing?.score ?? 10);
  const [options, setOptions] = useState<{ text: string; imageUrl: string; isCorrect: boolean }[]>(
    editing?.options?.length
      ? editing.options.map((o) => ({ text: o.text, imageUrl: o.imageUrl ?? "", isCorrect: Boolean(o.isCorrect) }))
      : [
          { text: "", imageUrl: "", isCorrect: true },
          { text: "", imageUrl: "", isCorrect: false },
          { text: "", imageUrl: "", isCorrect: false },
          { text: "", imageUrl: "", isCorrect: false },
        ],
  );
  const [uploading, setUploading] = useState(false);
  const [uploadingOption, setUploadingOption] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const updateOption = (
    i: number,
    patch: Partial<{ text: string; imageUrl: string; isCorrect: boolean }>,
  ) => {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));
  };

  const handleOptionUpload = async (i: number, file: File | undefined) => {
    if (!file) return;
    setUploadingOption(i);
    try {
      const url = await apiUploadImage(file);
      updateOption(i, { imageUrl: url });
    } catch (err) {
      onError(err instanceof Error ? err.message : "Gagal mengunggah gambar opsi.");
    } finally {
      setUploadingOption(null);
    }
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await apiUploadImage(file);
      setImageUrl(url);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !imageUrl.trim()) return onError("Soal wajib memiliki teks atau gambar.");
    if (type === "PG") {
      const filled = options.filter((o) => o.text.trim() || o.imageUrl.trim());
      if (filled.length < 2) return onError("Soal PG wajib memiliki minimal 2 opsi.");
      const correct = filled.filter((o) => o.isCorrect);
      if (multipleCorrect) {
        if (correct.length < 1) return onError("Wajib memilih minimal 1 kunci jawaban.");
      } else if (correct.length !== 1) {
        return onError("Wajib memilih tepat 1 kunci jawaban.");
      }
    }
    setSaving(true);
    try {
      const payload = {
        type,
        text,
        imageUrl: imageUrl.trim() || undefined,
        multipleCorrect: type === "PG" && multipleCorrect,
        score: Number(score),
        options:
          type === "PG"
            ? options
                .filter((o) => o.text.trim() || o.imageUrl.trim())
                .map((o) => ({ text: o.text, imageUrl: o.imageUrl.trim() || null, isCorrect: o.isCorrect }))
            : undefined,
      };
      if (editing) {
        await updateQuestion(editing.id, payload);
      } else {
        await createQuestion(examId, payload);
      }
      await onSaved();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menyimpan soal.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "Edit Soal" : "Tambah Soal"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Jenis Soal">
          <select value={type} onChange={(e) => setType(e.target.value as QuestionType)} className={inputCls}>
            <option value="PG">Pilihan Ganda</option>
            <option value="ESSAY">Essay</option>
          </select>
        </Field>
        <Field label="Teks Soal (opsional bila ada gambar)">
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} className={inputCls} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Bobot / Skor *">
            <input type="number" min={0} max={1000} step="0.5" value={score} onChange={(e) => setScore(Number(e.target.value))} required className={inputCls} />
          </Field>
        </div>

        <Field label="Gambar Soal (opsional)">
          <div className="flex flex-wrap items-center gap-3">
            {imageUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={imageUrl} alt="Gambar soal" className="h-14 w-20 shrink-0 rounded-lg border border-slate-200 object-cover" />
            )}
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="URL gambar, atau gunakan tombol Upload"
              className={`${inputCls} min-w-0 flex-1`}
            />
            <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border-[1.5px] border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-primary-400">
              {uploading ? <SpinnerGap size={14} className="animate-spin" /> : <CloudArrowUp size={14} weight="bold" />}
              Upload
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const picked = e.target.files?.[0]; e.target.value = ""; void handleUpload(picked); }} />
            </label>
            {imageUrl && (
              <button
                type="button"
                onClick={() => setImageUrl("")}
                title="Hapus gambar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-red-300 hover:text-red-600"
              >
                <X size={13} weight="bold" />
              </button>
            )}
          </div>
        </Field>

        {type === "PG" && (
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={multipleCorrect}
                onChange={(e) => setMultipleCorrect(e.target.checked)}
                className="h-4 w-4 accent-primary-900"
              />
              Banyak jawaban benar (multi-select)
            </label>
            <span className="-mt-1 text-xs text-slate-400">
              Aktifkan bila soal memiliki lebih dari satu kunci jawaban. Siswa akan memilih beberapa opsi sekaligus.
            </span>
          </div>
        )}

        {type === "PG" && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-slate-700">Opsi Jawaban & Kunci</span>
            <span className="-mt-1 text-xs text-slate-400">Opsi boleh berupa teks, gambar, atau keduanya.</span>
            {options.map((o, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600" title="Tandai sebagai kunci jawaban">
                    <input
                      type={multipleCorrect ? "checkbox" : "radio"}
                      name={multipleCorrect ? undefined : "kunci"}
                      checked={o.isCorrect}
                      onChange={() =>
                        setOptions((prev) =>
                          prev.map((p, idx) => ({
                            ...p,
                            isCorrect: multipleCorrect ? (idx === i ? !p.isCorrect : p.isCorrect) : idx === i,
                          })),
                        )
                      }
                      className="h-4 w-4 accent-primary-900"
                    />
                    Kunci
                  </label>
                  <input
                    type="text"
                    value={o.text}
                    onChange={(e) => updateOption(i, { text: e.target.value })}
                    placeholder={o.imageUrl ? `Teks opsi ${String.fromCharCode(65 + i)} (opsional)` : `Opsi ${String.fromCharCode(65 + i)}`}
                    className={`${inputCls} min-w-[8rem] flex-1`}
                  />
                  <label
                    title="Upload gambar opsi"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-primary-400 hover:text-primary-700"
                  >
                    {uploadingOption === i ? (
                      <SpinnerGap size={15} className="animate-spin" />
                    ) : (
                      <ImageSquare size={15} weight="bold" />
                    )}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const picked = e.target.files?.[0]; e.target.value = ""; void handleOptionUpload(i, picked); }} />
                  </label>
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
                    disabled={options.length <= 2}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-red-300 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash size={13} weight="bold" />
                  </button>
                </div>
                {o.imageUrl && (
                  <div className="mt-2 flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={o.imageUrl} alt={`Gambar opsi ${String.fromCharCode(65 + i)}`} className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain" />
                    <input
                      type="text"
                      value={o.imageUrl}
                      onChange={(e) => updateOption(i, { imageUrl: e.target.value })}
                      placeholder="URL gambar opsi"
                      className={`${inputCls} flex-1 text-xs`}
                    />
                    <button
                      type="button"
                      onClick={() => updateOption(i, { imageUrl: "" })}
                      title="Hapus gambar opsi"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 text-slate-500 hover:border-red-300 hover:text-red-600"
                    >
                      <X size={13} weight="bold" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setOptions((prev) => [...prev, { text: "", imageUrl: "", isCorrect: false }])}
              className="inline-flex items-center gap-1 self-start rounded-lg border-[1.5px] border-dashed border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:border-primary-400 hover:text-primary-700"
            >
              <Plus size={13} weight="bold" /> Tambah Opsi
            </button>
          </div>
        )}

        <FormActions saving={saving} onCancel={onClose} saveLabel="Simpan Soal" />
      </form>
    </Modal>
  );
}

/* ============================== Panel Hasil & Koreksi ============================== */

const RESULT_SORT_OPTIONS: Array<{ value: ExamResultSort; label: string }> = [
  { value: "tertinggi", label: "Nilai tertinggi" },
  { value: "terendah", label: "Nilai terendah" },
  { value: "absen", label: "Absen (NIS)" },
  { value: "nama", label: "Nama A-Z" },
];

function compareResultNis(a: ExamResult, b: ExamResult): number {
  const na = a.nis ? Number(a.nis) : NaN;
  const nb = b.nis ? Number(b.nis) : NaN;
  const aNum = Number.isFinite(na);
  const bNum = Number.isFinite(nb);
  if (aNum && bNum && na !== nb) return na - nb;
  if (aNum !== bNum) return aNum ? -1 : 1;
  return (
    (a.nis ?? "").localeCompare(b.nis ?? "", "id") ||
    (a.studentName ?? "").localeCompare(b.studentName ?? "", "id")
  );
}

function sortExamResults(
  rows: ExamResult[],
  sort: ExamResultSort,
  absenById: Map<string, number>,
): ExamResult[] {
  const absenOf = (row: ExamResult) => absenById.get(row.id) ?? Number.MAX_SAFE_INTEGER;
  return [...rows].sort((a, b) => {
    if (sort === "absen") return absenOf(a) - absenOf(b);
    if (sort === "nama") {
      return (
        (a.studentName ?? "").localeCompare(b.studentName ?? "", "id") ||
        absenOf(a) - absenOf(b)
      );
    }
    const diff = sort === "tertinggi" ? b.totalScore - a.totalScore : a.totalScore - b.totalScore;
    return diff || absenOf(a) - absenOf(b);
  });
}

function ResultsPanel(props: { exam: Exam; onError: (msg: string, status?: number) => void }) {
  const { exam, onError } = props;
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<ExamResult | null>(null);
  const [sort, setSort] = useState<ExamResultSort>("tertinggi");
  const [kelasFilter, setKelasFilter] = useState("all");
  const [downloading, setDownloading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setResults(await getExamResults(exam.id));
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal memuat hasil.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setLoading(false);
    }
  }, [exam.id, onError]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(handle);
  }, [refresh]);

  /* Nomor absen tetap per kelas walau tampilan diurutkan dengan cara lain. */
  const absenById = useMemo(() => {
    const map = new Map<string, number>();
    const byKelas = new Map<string, ExamResult[]>();
    for (const r of results) {
      const key = r.kelas || "Tanpa kelas";
      const list = byKelas.get(key) ?? [];
      list.push(r);
      byKelas.set(key, list);
    }
    for (const rows of byKelas.values()) {
      [...rows].sort(compareResultNis).forEach((row, index) => map.set(row.id, index + 1));
    }
    return map;
  }, [results]);

  const classes = useMemo(
    () =>
      [...new Set(results.map((r) => r.kelas || "Tanpa kelas"))].sort((a, b) =>
        a.localeCompare(b, "id"),
      ),
    [results],
  );

  const groups = useMemo(() => {
    const byKelas = new Map<string, ExamResult[]>();
    for (const r of results) {
      const key = r.kelas || "Tanpa kelas";
      if (kelasFilter !== "all" && key !== kelasFilter) continue;
      const list = byKelas.get(key) ?? [];
      list.push(r);
      byKelas.set(key, list);
    }
    return [...byKelas.entries()]
      .sort(([a], [b]) => a.localeCompare(b, "id"))
      .map(([kelas, rows]) => ({
        kelas,
        rows: sortExamResults(rows, sort, absenById),
      }));
  }, [results, kelasFilter, sort, absenById]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadExamResultsXlsx(exam.id, {
        kelas: kelasFilter === "all" ? undefined : kelasFilter,
        sort,
      });
    } catch (err) {
      onError(
        err instanceof UjianError ? err.message : "Gagal mengunduh nilai.",
        err instanceof UjianError ? err.status : undefined,
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {loading ? (
        <div className="grid gap-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">
          Belum ada siswa yang mengerjakan ujian ini.
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="hasil-kelas" className="text-xs font-semibold text-slate-500">
                Kelas
              </label>
              <select
                id="hasil-kelas"
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="all">Semua kelas</option>
                {classes.map((kelas) => (
                  <option key={kelas} value={kelas}>
                    {kelas}
                  </option>
                ))}
              </select>

              <label htmlFor="hasil-sort" className="ml-1 text-xs font-semibold text-slate-500">
                Urutkan
              </label>
              <select
                id="hasil-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as ExamResultSort)}
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                {RESULT_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-900 px-4 py-2 font-display text-xs font-bold text-white transition-all hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {downloading ? (
                <SpinnerGap size={15} weight="bold" className="animate-spin" />
              ) : (
                <DownloadSimple size={15} weight="bold" />
              )}
              {downloading ? "Menyiapkan..." : "Unduh XLSX"}
            </button>
          </div>

          {groups.map((group) => (
            <section key={group.kelas} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-display text-sm font-bold text-primary-900">Kelas {group.kelas}</h3>
                <span className="text-xs text-slate-400">{group.rows.length} siswa</span>
              </div>
              <div className="grid gap-3">
                {group.rows.map((r) => {
                  const percent = r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0;
                  return (
                    <article key={r.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">{r.studentName}</p>
                        <p className="text-xs text-slate-400">
                          No. {absenById.get(r.id) ?? "-"} · {r.username}
                          {r.nis ? ` · NIS ${r.nis}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5">
                        <div className="text-right">
                          <p className="font-display text-lg font-bold tabular-nums text-primary-900">
                            {r.totalScore}
                            <span className="text-xs text-slate-400">/{r.maxScore}</span>
                          </p>
                          <p className="text-[0.62rem] text-slate-400">{percent}%</p>
                        </div>
                        {r.status === "PENDING_ESSAY" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-700">
                            <Hourglass size={14} weight="fill" /> Perlu Koreksi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-leaf-400/15 px-3 py-1.5 text-xs font-bold text-leaf-600">
                            <CheckCircle size={14} weight="fill" /> {r.status === "GRADED" ? "Terverifikasi" : "Nilai"}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetail(r)}
                          className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-slate-300 px-3 py-2 text-xs font-bold text-slate-600 hover:border-primary-400 hover:text-primary-700"
                        >
                          <Eye size={14} weight="bold" /> Lihat Jawaban
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {detail && (
        <AnswersModal
          examId={exam.id}
          result={detail}
          onClose={() => setDetail(null)}
          onSaved={async () => {
            setDetail(null);
            await refresh();
          }}
          onError={onError}
        />
      )}
    </div>
  );
}

function AnswersModal(props: {
  examId: string;
  result: ExamResult;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onError: (msg: string, status?: number) => void;
}) {
  const { examId, result, onClose, onSaved, onError } = props;
  const [answers, setAnswers] = useState<GradableAnswer[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const needsGrading = result.status === "PENDING_ESSAY";

  useEffect(() => {
    let cancelled = false;
    getExamResultAnswers(examId, result.id)
      .then((list) => {
        if (cancelled) return;
        setAnswers(list);
        const init: Record<string, number> = {};
        for (const a of list) {
          if (a.type === "ESSAY") init[a.questionId] = a.gradedScore ?? 0;
        }
        setScores(init);
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) onError(err instanceof UjianError ? err.message : "Gagal memuat jawaban.", err instanceof UjianError ? err.status : undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [examId, result.id, onError]);

  const hasEssay = answers.some((a) => a.type === "ESSAY");

  const labels = useMemo(() => {
    const map = new Map<string, string>();
    let pg = 0;
    let essay = 0;
    for (const a of answers) {
      if (a.type === "PG") {
        pg += 1;
        map.set(a.questionId, `PG ${pg}`);
      } else {
        essay += 1;
        map.set(a.questionId, `Essay ${essay}`);
      }
    }
    return map;
  }, [answers]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!needsGrading || !hasEssay) return;
    const grades = Object.entries(scores).map(([questionId, score]) => ({ questionId, score: Number(score) || 0 }));
    setSaving(true);
    try {
      await gradeEssay(result.id, grades);
      await onSaved();
    } catch (err) {
      onError(err instanceof UjianError ? err.message : "Gagal menyimpan koreksi.", err instanceof UjianError ? err.status : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Jawaban - ${result.studentName ?? "Siswa"}`} onClose={onClose}>
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-slate-400">
          <SpinnerGap size={20} weight="bold" className="animate-spin" /> Memuat jawaban...
        </div>
      ) : answers.length === 0 ? (
        <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-500">Belum ada soal pada ujian ini.</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-500">
              {result.kelas || "Tanpa kelas"} · {result.username}
            </span>
            <span className="font-display font-bold text-primary-900">
              {result.totalScore}/{result.maxScore} · PG {result.pgScore} · Essay {result.essayScore}
            </span>
          </div>

          {answers.map((a) => {
            const label = labels.get(a.questionId) ?? "";
            if (a.type === "PG") {
              const chosen = a.multipleCorrect ? (a.optionIds ?? []) : a.optionId ? [a.optionId] : [];
              const correct = a.multipleCorrect ? (a.correctOptionIds ?? []) : a.correctOptionId ? [a.correctOptionId] : [];
              const correctSet = new Set(correct);
              const isCorrect = chosen.length > 0 && chosen.length === correct.length && chosen.every((id) => correctSet.has(id));
              return (
                <div key={a.questionId} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-800">
                      {label}. {a.text || <span className="italic text-slate-400">(gambar)</span>}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-bold ${
                        isCorrect ? "bg-leaf-400/15 text-leaf-600" : "bg-red-50 text-red-600"
                      }`}
                    >
                      {isCorrect ? "Benar" : chosen.length === 0 ? "Tidak dijawab" : "Salah"}
                    </span>
                  </div>
                  {a.imageUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={a.imageUrl} alt={`Gambar soal ${label}`} className="mt-2 max-h-40 rounded-lg border border-slate-200 object-contain" />
                  )}
                  <div className="mt-3 grid gap-1.5">
                    {a.options.map((o, oi) => {
                      const picked = chosen.includes(o.id);
                      return (
                        <div
                          key={o.id}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                            picked
                              ? o.isCorrect
                                ? "border-leaf-400 bg-leaf-400/10"
                                : "border-red-300 bg-red-50"
                              : o.isCorrect
                                ? "border-leaf-400/50 bg-leaf-400/[0.06]"
                                : "border-slate-200"
                          }`}
                        >
                          <span className="font-bold text-slate-500">{String.fromCharCode(65 + oi)}.</span>
                          <div className="min-w-0 flex-1">
                            {o.text || <span className="italic text-slate-400">(gambar)</span>}
                            {o.imageUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={o.imageUrl} alt={`Gambar opsi ${String.fromCharCode(65 + oi)}`} className="mt-1 max-h-28 rounded border border-slate-200 object-contain" />
                            )}
                          </div>
                          <span className="flex shrink-0 flex-wrap justify-end gap-1">
                            {picked && (
                              <span className="rounded-full bg-primary-900 px-2 py-0.5 text-[0.6rem] font-bold text-white">Jawaban siswa</span>
                            )}
                            {o.isCorrect && (
                              <span className="rounded-full bg-leaf-600 px-2 py-0.5 text-[0.6rem] font-bold text-white">Kunci</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Skor: {a.gradedScore ?? 0} / {a.score}
                  </p>
                </div>
              );
            }

            return (
              <div key={a.questionId} className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  {label}. {a.text}
                </p>
                {a.imageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={a.imageUrl} alt={`Gambar soal ${label}`} className="mt-2 max-h-40 rounded-lg border border-slate-200 object-contain" />
                )}
                <div className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 px-4 py-3 text-sm italic text-slate-600">
                  {a.answerText?.trim() ? a.answerText : <span className="text-slate-400">(siswa tidak mengisi jawaban)</span>}
                </div>
                {needsGrading ? (
                  <div className="mt-3 flex items-center gap-3">
                    <label className="text-xs font-semibold text-slate-600">Skor (maks {a.score}):</label>
                    <input
                      type="number"
                      min={0}
                      max={a.score}
                      step="0.5"
                      value={scores[a.questionId] ?? 0}
                      onChange={(e) => setScores((prev) => ({ ...prev, [a.questionId]: Number(e.target.value) }))}
                      className={inputCls}
                    />
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">
                    Skor: {a.gradedScore ?? 0} / {a.score}
                  </p>
                )}
              </div>
            );
          })}

          {needsGrading && hasEssay ? (
            <FormActions saving={saving} onCancel={onClose} saveLabel="Simpan Koreksi & Nilai" />
          ) : (
            <div className="mt-1 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800"
              >
                Selesai
              </button>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}

/* ============================== Shared UI ============================== */

const inputCls =
  "rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15";

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-slate-700">{props.label}</label>
      {props.children}
    </div>
  );
}

function FormActions(props: { saving: boolean; onCancel: () => void; saveLabel: string }) {
  return (
    <div className="mt-1 flex items-center justify-end gap-2">
      <button type="button" onClick={props.onCancel} className="rounded-lg border-[1.5px] border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-slate-400">
        Batal
      </button>
      <button
        type="submit"
        disabled={props.saving}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.saving ? (
          <>
            <SpinnerGap size={16} weight="bold" className="animate-spin" /> Menyimpan...
          </>
        ) : (
          props.saveLabel
        )}
      </button>
    </div>
  );
}

function Modal(props: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-10" onClick={props.onClose}>
      <div
        className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(1,51,153,0.4)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-primary-900">{props.title}</h3>
          <button type="button" onClick={props.onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} weight="bold" />
          </button>
        </div>
        {props.children}
      </div>
    </div>
  );
}
