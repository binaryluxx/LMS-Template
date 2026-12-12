"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChalkboardTeacher, LockKey, SpinnerGap, UsersThree, WarningCircle } from "@/components/icons";
import { loginGuru, loginStudent, UjianError } from "@/lib/ujian";
import { getSession as getStudentSession } from "@/lib/ujian-session";
import { getSession as getTeacherSession, setSession as setTeacherSession } from "@/lib/absensi-session";
import { BrandMark } from "@/components/BrandMark";

export type UjianRole = "siswa" | "guru";

const copy: Record<UjianRole, { title: string; subtitle: string; icon: typeof UsersThree }> = {
  siswa: {
    title: "Login Siswa",
    subtitle: "Kerjakan ujian & lihat hasil nilai",
    icon: UsersThree,
  },
  guru: {
    title: "Login Guru",
    subtitle: "Kelola mapel, ujian, soal & koreksi",
    icon: ChalkboardTeacher,
  },
};

export function UjianLogin({ role }: { role: UjianRole }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { title, subtitle, icon: Icon } = copy[role];

  useEffect(() => {
    // Sudah punya sesi = tidak perlu login ulang.
    const handle = setTimeout(() => {
      if (getStudentSession()) {
        router.replace("/ujian/mapel");
        return;
      }
      if (getTeacherSession()) router.replace("/ujian/guru");
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (role === "siswa") {
        await loginStudent(username, password);
        router.push("/ujian/mapel");
        router.refresh();
      } else {
        const teacher = await loginGuru(username, password);
        setTeacherSession(teacher);
        router.push("/ujian/guru");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof UjianError ? err.message : "Gagal terhubung ke layanan ujian.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4 py-24">
      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_rgba(1,51,153,0.12)]">
          <div className="relative overflow-hidden bg-gradient-to-br from-primary-900 to-primary-800 px-8 py-10 text-center text-white">
            <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="relative">
              <BrandMark className="mx-auto h-16 w-16 text-lg" />
              <div className="mx-auto mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                <Icon size={24} weight="fill" className="text-lime-400" />
              </div>
              <h1 className="mt-3 font-display text-xl font-bold">{title}</h1>
              <p className="mt-1 text-sm text-white/70">{subtitle}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-8 py-8">
            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ujian-username" className="text-sm font-semibold text-slate-700">
                {role === "siswa" ? "Username / NIS / NISN" : "Username Guru"}
              </label>
              <input
                id="ujian-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={role === "siswa" ? "Username, NIS, atau NISN" : "Username guru"}
                required
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ujian-password" className="text-sm font-semibold text-slate-700">
                Password
              </label>
              <input
                id="ujian-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-900 px-6 py-3 font-display text-sm font-bold text-white transition-all duration-200 hover:bg-primary-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <SpinnerGap size={18} weight="bold" className="animate-spin" />
                  Memeriksa...
                </>
              ) : (
                <>
                  <LockKey size={18} weight="fill" />
                  Masuk
                </>
              )}
            </button>

            <Link
              href={role === "siswa" ? "/ujian" : "/ujian"}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline"
            >
              <ArrowLeft size={14} weight="bold" />
              Kembali ke Portal Ujian
            </Link>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Area terbatas untuk siswa dan guru.
        </p>
      </div>
    </section>
  );
}
