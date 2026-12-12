"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKey, SpinnerGap, WarningCircle } from "@/components/icons";
import { AttendanceError, loginTeacher } from "@/lib/absensi";
import { getSession, setSession } from "@/lib/absensi-session";
import { BrandMark } from "@/components/BrandMark";

export function TeacherLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Guru yang sudah login langsung masuk portal absensi.
    const handle = setTimeout(() => {
      if (getSession()) router.replace("/absensi");
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const teacher = await loginTeacher(username, password);
      setSession(teacher);
      router.push("/absensi");
      router.refresh();
    } catch (err) {
      setError(err instanceof AttendanceError ? err.message : "Gagal terhubung ke layanan absensi.");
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
              <h1 className="mt-4 font-display text-xl font-bold">Portal Absensi Guru</h1>
              <p className="mt-1 text-sm text-white/70">Presensi & Jurnal Mengajar</p>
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
              <label htmlFor="teacher-username" className="text-sm font-semibold text-slate-700">
                Username Guru
              </label>
              <input
                id="teacher-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="Username guru"
                required
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="teacher-password" className="text-sm font-semibold text-slate-700">
                Password
              </label>
              <input
                id="teacher-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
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
                  Masuk Absensi
                </>
              )}
            </button>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-primary-600 underline-offset-2 hover:underline"
            >
              <ArrowLeft size={14} weight="bold" />
              Kembali ke Beranda
            </Link>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Area terbatas untuk tenaga pendidik.
        </p>
      </div>
    </section>
  );
}