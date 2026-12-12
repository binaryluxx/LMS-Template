"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  ChalkboardTeacher,
  Clock,
  LockKey,
  ShieldCheck,
  SignOut,
  SpinnerGap,
  WarningCircle,
} from "@/components/icons";
import { getSession, clearSession as clearStudentSession } from "@/lib/ujian-session";
import { logoutStudent, listCourses, UjianError } from "@/lib/ujian";
import { getSession as getTeacherSession, clearSession as clearTeacherSession } from "@/lib/absensi-session";
import { apiMe } from "@/lib/admin-api";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import type { Course, User } from "@/lib/types";
import { siteConfig } from "@/lib/site";
import { BrandMark } from "@/components/BrandMark";

type Role = "student" | "teacher" | "admin" | null;

export function MapelDashboard() {
  const router = useRouter();
  const [role, setRole] = useState<Role>(null);
  const [student, setStudent] = useState<User | null>(null);
  const [teacherName, setTeacherName] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      const s = getSession();
      if (s) {
        setStudent(s);
        setRole("student");
        setChecking(false);
        return;
      }
      const t = getTeacherSession();
      if (t) {
        setTeacherName(t.name);
        setRole("teacher");
        setChecking(false);
        return;
      }
      void apiMe()
        .then(() => {
          setRole("admin");
          setChecking(false);
        })
        .catch(() => {
          router.replace("/ujian");
        });
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  useEffect(() => {
    if (!role) return;
    let cancelled = false;
    listCourses()
      .then((items) => {
        if (!cancelled) {
          setCourses(items);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const ue = err instanceof UjianError ? err : null;
          if (ue?.status === 401) {
            if (role === "student") clearStudentSession();
            if (role === "teacher") clearTeacherSession();
            router.replace("/ujian");
            return;
          }
          setError(ue ? ue.message : "Gagal memuat daftar mapel.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [role, router]);

  const handleLogout = async () => {
    if (role === "student") {
      await logoutStudent();
      router.replace("/ujian");
    } else {
      clearTeacherSession();
      router.replace("/ujian");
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

  if (!role) return null;

  return (
    <div className="min-h-[100dvh] bg-slate-100 pb-12">
      <header className="border-b border-slate-200 bg-white">
        <div className="container flex flex-col gap-3 py-4 sm:py-5">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Kembali ke beranda utama">
              <BrandMark className="h-10 w-10 text-xs sm:h-11 sm:w-11" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-display text-sm font-bold text-primary-900 sm:text-[0.95rem]">
                  {siteConfig.shortName}
                </span>
                <span className="truncate text-[0.62rem] font-medium uppercase tracking-wide text-slate-400 sm:text-[0.65rem]">
                  {siteConfig.tagline}
                </span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2">
              {(role === "student" || role === "teacher") && (
                <button
                  type="button"
                  onClick={() => setShowPassword(true)}
                  title="Ubah Password"
                  aria-label="Ubah Password"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-600 transition-all duration-200 hover:border-primary-600 hover:text-primary-600 active:scale-[0.97] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm sm:font-semibold"
                >
                  <LockKey size={16} weight="bold" />
                  <span className="hidden sm:inline">Ubah Password</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                aria-label="Keluar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-slate-300 bg-white text-slate-600 transition-all duration-200 hover:border-red-300 hover:text-red-600 active:scale-[0.97] sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm sm:font-semibold"
              >
                <SignOut size={16} weight="bold" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
              <ShieldCheck size={16} weight="fill" className="shrink-0 text-leaf-600" />
              <span className="truncate">
                {role === "student" && student && (
                  <>
                    Masuk sebagai <span className="font-semibold text-primary-900">{student.name}</span>{" "}
                    <span className="text-slate-400">({student.kelas})</span>
                  </>
                )}
                {role === "teacher" && (
                  <>
                    Masuk sebagai Guru <span className="font-semibold text-primary-900">{teacherName}</span>
                  </>
                )}
                {role === "admin" && <>Masuk sebagai Admin</>}
              </span>
            </p>
            <Link
              href={role === "student" ? "/ujian/hasil" : "/ujian/guru"}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline sm:text-sm"
            >
              {role === "student" ? "Lihat Hasil Nilai" : "Buka Konsol Manajemen"} <ArrowRight size={14} weight="bold" />
            </Link>
          </div>
        </div>
      </header>

      <main className="container flex flex-col gap-6 py-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-primary-900 sm:text-2xl">Dashboard Mata Pelajaran</h1>
            <p className="mt-1 text-sm text-slate-500">
              {role === "student" && "Pilih mapel untuk melihat ujian yang tersedia."}
              {role === "teacher" && "Ini mapel yang Anda ampu. Kelola ujian dan soal dari sini."}
              {role === "admin" && "Akses penuh seluruh mapel, ujian, dan soal."}
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline sm:text-sm"
          >
            <ArrowLeft size={14} weight="bold" />
            Beranda Utama
          </Link>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-400">
            Belum ada mata pelajaran yang tersedia.
          </div>
        ) : (
          <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <article
                key={course.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(1,51,153,0.14)]"
              >
                <div className="relative h-40 overflow-hidden bg-primary-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={course.thumbnailUrl}
                    alt={course.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary-900/85 px-2.5 py-1 text-[0.65rem] font-semibold text-white backdrop-blur">
                    <BookOpenText size={12} weight="fill" /> {course.name}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <h2 className="font-display text-base font-bold text-primary-900">{course.name}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <ChalkboardTeacher size={14} weight="fill" className="text-primary-600" />
                      <span className="truncate">{course.teacherName}</span>
                    </p>
                  </div>
                  <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-slate-500">{course.description}</p>

                  {role === "student" ? (
                    <Link
                      href={`/ujian/mapel/${course.id}`}
                      className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-4 py-2.5 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.98]"
                    >
                      Lihat Ujian <ArrowRight size={15} weight="bold" />
                    </Link>
                  ) : (
                    <Link
                      href="/ujian/guru"
                      className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border-[1.5px] border-primary-900 bg-white px-4 py-2.5 font-display text-sm font-bold text-primary-900 transition-all duration-200 hover:bg-primary-900 hover:text-white active:scale-[0.98]"
                    >
                      Kelola Mapel <Clock size={15} weight="bold" />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} {siteConfig.fullName}. Sistem Ujian Online.
        </p>
      </main>

      {showPassword && (role === "student" || role === "teacher") && (
        <ChangePasswordDialog
          endpoint={role === "student" ? "/api/students/password" : "/api/teachers/password"}
          onClose={() => setShowPassword(false)}
        />
      )}
    </div>
  );
}
