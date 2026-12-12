"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  CheckCircle,
  Clock,
  ListChecks,
  LockKey,
  Play,
  ShieldCheck,
  SpinnerGap,
  WarningCircle,
} from "@/components/icons";
import { getSession, clearSession } from "@/lib/ujian-session";
import { listExams, getCourse, startExam, UjianError } from "@/lib/ujian";
import type { Course, Exam, User } from "@/lib/types";
import { siteConfig } from "@/lib/site";

const timeFmt = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

function formatTime(d: Date): string {
  return timeFmt.format(d);
}

function formatRange(startAt: string, endAt: string): string {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const day = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(start);
  return `${day} · ${formatTime(start)} - ${formatTime(end)} WIB`;
}

function examAvailability(exam: Exam): "segera" | "berlangsung" | "berakhir" {
  const now = Date.now();
  if (now < new Date(exam.startAt).getTime()) return "segera";
  if (now > new Date(exam.endAt).getTime()) return "berakhir";
  return "berlangsung";
}

export function ExamListPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const courseId = params.id;

  const [student, setStudent] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  const [course, setCourse] = useState<Course | null>(null);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [startingId, setStartingId] = useState<string | null>(null);

  const [codeExam, setCodeExam] = useState<Exam | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);

  const handleUnauthorized = useCallback(() => {
    clearSession();
    router.replace("/ujian/login/siswa");
  }, [router]);

  useEffect(() => {
    const handle = setTimeout(() => {
      const s = getSession();
      if (s) {
        setStudent(s);
        setChecking(false);
      } else {
        router.replace("/ujian");
      }
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  useEffect(() => {
    if (!student) return;
    let cancelled = false;
    Promise.all([getCourse(courseId), listExams(courseId)])
      .then(([c, e]) => {
        if (!cancelled) {
          setCourse(c);
          setExams(e);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const ue = err instanceof UjianError ? err : null;
          if (ue?.status === 401) {
            handleUnauthorized();
            return;
          }
          setError(
            ue?.status === 404
              ? "Mapel/ujian ini belum dipublikasikan atau sudah tidak tersedia. Hubungi guru Anda."
              : ue
                ? ue.message
                : "Gagal memuat ujian.",
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [student, courseId, handleUnauthorized]);

  const beginExam = async (exam: Exam, password?: string) => {
    setStartingId(exam.id);
    setError(null);
    try {
      const payload = await startExam(exam.id, password);
      router.push(`/ujian/kerjakan/${payload.session.id}`);
    } catch (err) {
      const ue = err instanceof UjianError ? err : null;
      if (ue?.status === 401) {
        handleUnauthorized();
        return;
      }
      setError(ue ? ue.message : "Gagal memulai ujian.");
    } finally {
      setStartingId(null);
    }
  };

  const handleStart = (exam: Exam) => {
    if (exam.hasPassword && exam.studentStatus !== "ACTIVE") {
      setCode("");
      setCodeError(null);
      setCodeExam(exam);
      return;
    }
    void beginExam(exam);
  };

  const submitCode = async () => {
    if (!codeExam || codeBusy) return;
    setCodeBusy(true);
    setCodeError(null);
    try {
      const payload = await startExam(codeExam.id, code);
      setCodeExam(null);
      router.push(`/ujian/kerjakan/${payload.session.id}`);
    } catch (err) {
      const ue = err instanceof UjianError ? err : null;
      if (ue?.status === 401) {
        setCodeExam(null);
        handleUnauthorized();
        return;
      }
      if (ue?.status === 403 || ue?.status === 409) {
        setCodeError(ue.message);
      } else {
        setCodeError("Gagal memulai ujian. Coba lagi.");
      }
    } finally {
      setCodeBusy(false);
    }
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

  if (!student) return null;

  return (
    <div className="min-h-[100dvh] bg-slate-100 pb-12">
      <div className="relative overflow-hidden bg-gradient-to-br from-primary-900 to-primary-800 pt-[72px]">
        <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container relative flex flex-col gap-4 py-10 text-white sm:py-14">
          <Link href="/ujian/mapel" className="inline-flex items-center gap-1 text-xs font-semibold text-white/70 hover:text-white">
            <ArrowLeft size={14} weight="bold" /> Dashboard Mapel
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            {course && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={course.thumbnailUrl}
                alt={course.name}
                className="h-16 w-16 rounded-xl object-cover ring-2 ring-white/20"
              />
            )}
            <div>
              <h1 className="font-display text-xl font-bold sm:text-2xl">{course?.name ?? "Mata Pelajaran"}</h1>
              <p className="mt-1 text-sm text-white/70">
                Guru Pengampu: <span className="font-semibold text-white">{course?.teacherName}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="container flex flex-col gap-6 py-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-primary-900">Daftar Ujian</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {student.name} ({student.kelas}) · Pilih ujian untuk mulai mengerjakan.
            </p>
          </div>
          <Link
            href="/ujian/hasil"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline sm:text-sm"
          >
            Lihat Hasil Nilai <ArrowRight size={14} weight="bold" />
          </Link>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : exams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">
            Belum ada ujian yang tersedia untuk mapel ini.
          </div>
        ) : (
          <div className="grid gap-4">
            {exams.map((exam) => {
              const availability = examAvailability(exam);
              const status =
                exam.studentStatus === "SUBMITTED" || exam.studentStatus === "EXPIRED" || exam.studentStatus === "LOCKED"
                  ? "selesai"
                  : exam.studentStatus === "ACTIVE"
                    ? "berjalan"
                    : availability;
              const disabled = status === "berakhir" || status === "selesai";

              return (
                <article
                  key={exam.id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:p-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-primary-900 sm:text-lg">{exam.title}</h3>
                      {exam.studentStatus === "ACTIVE" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[0.65rem] font-bold text-amber-700">
                          <Play size={11} weight="fill" /> SEDANG BERJALAN
                        </span>
                      )}
                      {status === "selesai" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[0.65rem] font-bold text-slate-500">
                          <CheckCircle size={11} weight="fill" /> SELESAI
                        </span>
                      ) : availability === "berakhir" && !exam.studentStatus ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[0.65rem] font-bold text-red-600">
                          <Clock size={11} weight="fill" /> WAKTU HABIS
                        </span>
                      ) : null}
                      {availability === "segera" && status !== "selesai" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-100 px-2.5 py-0.5 text-[0.65rem] font-bold text-primary-700">
                          SEGERA
                        </span>
                      )}
                    </div>
                    {exam.description && <p className="mt-1 text-xs text-slate-500">{exam.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarBlank size={14} weight="fill" className="text-primary-600" />
                        {formatRange(exam.startAt, exam.endAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} weight="fill" className="text-primary-600" />
                        {exam.durationMinutes} menit
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ListChecks size={14} weight="fill" className="text-primary-600" />
                        {exam.questionCount} soal
                      </span>
                      {exam.hasPassword && (
                        <span className="inline-flex items-center gap-1.5">
                          <LockKey size={14} weight="fill" className="text-primary-600" />
                          Butuh Kode Akses
                        </span>
                      )}
                    </div>
                    {availability === "berakhir" && !exam.studentStatus && (
                      <p className="mt-2 text-xs font-semibold text-red-600">
                        Waktu ujian sudah berakhir. Hubungi guru Anda bila belum sempat mengerjakan.
                      </p>
                    )}
                    {availability === "segera" && !exam.studentStatus && (
                      <p className="mt-2 text-xs font-semibold text-primary-600">
                        Ujian dibuka mulai {formatTime(new Date(exam.startAt))} WIB.
                      </p>
                    )}
                  </div>

                  {status === "selesai" ? (
                    <Link
                      href="/ujian/hasil"
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.98]"
                    >
                      <ShieldCheck size={16} weight="fill" /> Lihat Hasil
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStart(exam)}
                      disabled={disabled || startingId === exam.id}
                      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-display text-sm font-bold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                        exam.studentStatus === "ACTIVE"
                          ? "bg-amber-400 text-primary-900 hover:bg-amber-300"
                          : "bg-lime-400 text-primary-900 hover:bg-lime-300"
                      }`}
                    >
                      {startingId === exam.id ? (
                        <>
                          <SpinnerGap size={16} weight="bold" className="animate-spin" /> Menyiapkan...
                        </>
                      ) : exam.studentStatus === "ACTIVE" ? (
                        <>
                          <Play size={16} weight="fill" /> Lanjutkan Ujian
                        </>
                      ) : disabled ? (
                        "Ujian Berakhir"
                      ) : (
                        <>
                          <Play size={16} weight="fill" /> Mulai Ujian
                        </>
                      )}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <p className="text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} {siteConfig.fullName}. Sistem Ujian Online.
        </p>
      </main>

      {codeExam && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_24px_60px_rgba(1,51,153,0.4)] sm:p-8">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-primary-900">Kode Akses Ujian</h3>
              <button
                type="button"
                onClick={() => setCodeExam(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Tutup"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-slate-500">
              Ujian <strong className="text-slate-800">{codeExam.title}</strong> dilindungi kode akses.
              Masukkan kode yang diberikan guru untuk mulai mengerjakan.
            </p>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submitCode();
              }}
            >
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Kode akses"
                autoFocus
                autoComplete="off"
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-center text-lg font-bold tracking-[0.3em] text-slate-800 outline-none transition-all duration-200 placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
              {codeError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                  <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0" />
                  <span>{codeError}</span>
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCodeExam(null)}
                  className="rounded-lg border-[1.5px] border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-slate-400"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={codeBusy || !code.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {codeBusy ? (
                    <>
                      <SpinnerGap size={16} weight="bold" className="animate-spin" /> Memeriksa...
                    </>
                  ) : (
                    <>
                      <LockKey size={16} weight="fill" /> Masuk Ujian
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
