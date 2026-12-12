"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpenText, CheckCircle, Hourglass, ShieldCheck, SpinnerGap, Trophy } from "@/components/icons";
import { getSession, clearSession } from "@/lib/ujian-session";
import { getMyResults, UjianError } from "@/lib/ujian";
import type { ExamResult, User } from "@/lib/types";
import { siteConfig } from "@/lib/site";

export function ResultsPage() {
  const router = useRouter();
  const [student, setStudent] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);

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
    getMyResults()
      .then((items) => {
        if (!cancelled) {
          setResults(items);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof UjianError && err.status === 401) {
            clearSession();
            router.replace("/ujian/login/siswa");
            return;
          }
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [student, router]);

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

  const byCourse = new Map<string, { key: string; courseName: string; thumbnail: string; items: ExamResult[] }>();
  for (const r of results) {
    const key = r.courseId || r.courseName || "lainnya";
    if (!byCourse.has(key)) {
      byCourse.set(key, {
        key,
        courseName: r.courseName ?? "Lainnya",
        thumbnail: r.courseThumbnailUrl ?? "/images/placeholder.png",
        items: [],
      });
    }
    byCourse.get(key)!.items.push(r);
  }
  const groups = [...byCourse.values()];

  return (
    <div className="min-h-[100dvh] bg-slate-100 pb-12">
      <div className="relative overflow-hidden bg-gradient-to-br from-primary-900 to-primary-800 pt-[72px]">
        <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container relative flex flex-col gap-2 py-10 text-white sm:py-14">
          <Link href="/ujian/mapel" className="inline-flex items-center gap-1 text-xs font-semibold text-white/70 hover:text-white">
            <ArrowLeft size={14} weight="bold" /> Dashboard Mapel
          </Link>
          <h1 className="font-display text-xl font-bold sm:text-2xl">Rekapitulasi Hasil Nilai</h1>
          <p className="text-sm text-white/70">
            {student.name} ({student.kelas})
          </p>
        </div>
      </div>

      <main className="container flex flex-col gap-6 py-6 sm:py-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Trophy size={24} weight="fill" />
            </span>
            <p className="mt-3 text-sm text-slate-400">
              Belum ada nilai. Kerjakan ujian untuk melihat hasil di sini.
            </p>
            <Link
              href="/ujian/mapel"
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white"
            >
              Pilih Ujian
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-5 sm:grid-cols-2">
            {groups.map((group) => {
              const total = group.items.reduce((acc, r) => acc + r.totalScore, 0);
              const max = group.items.reduce((acc, r) => acc + r.maxScore, 0);
              return (
                <section
                  key={group.key}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-sm)]"
                >
                  <div className="flex items-center gap-3 border-b border-slate-100 p-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={group.thumbnail} alt={group.courseName} className="h-12 w-12 rounded-xl object-cover" />
                    <div className="min-w-0">
                      <h2 className="flex items-center gap-1.5 truncate font-display text-base font-bold text-primary-900">
                        <BookOpenText size={16} weight="fill" className="text-primary-600" />
                        {group.courseName}
                      </h2>
                      <p className="text-xs text-slate-400">
                        {group.items.length} ujian · Total {total}/{max}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col divide-y divide-slate-100">
                    {group.items.map((r) => {
                      const percent = r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0;
                      return (
                        <div key={r.id} className="flex items-center justify-between gap-3 p-5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">{r.examTitle}</p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {new Date(r.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            {r.status === "PENDING_ESSAY" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[0.65rem] font-bold text-amber-700">
                                <Hourglass size={11} weight="fill" /> Menunggu Koreksi
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-leaf-400/15 px-2.5 py-1 text-[0.65rem] font-bold text-leaf-600">
                                <CheckCircle size={11} weight="fill" /> {percent}%
                              </span>
                            )}
                            <div className="text-right">
                              <p className="font-display text-lg font-bold tabular-nums text-primary-900">
                                {r.totalScore}
                                <span className="text-xs font-medium text-slate-400">/{r.maxScore}</span>
                              </p>
                              {r.status === "GRADED" && (
                                <p className="flex items-center justify-end gap-0.5 text-[0.62rem] text-slate-400">
                                  <ShieldCheck size={10} weight="fill" className="text-leaf-600" /> otomatis
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <p className="text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} {siteConfig.fullName}. Sistem Ujian Online.
        </p>
      </main>
    </div>
  );
}
