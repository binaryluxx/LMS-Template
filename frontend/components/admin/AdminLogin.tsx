"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Key, SpinnerGap, WarningCircle } from "@phosphor-icons/react";
import { apiLogin, ApiError } from "@/lib/admin-api";
import { siteConfig } from "@/lib/site";
import { BrandMark } from "@/components/BrandMark";

export function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiLogin(username, password);
      router.push("/admin/panel");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setError("Terlalu banyak percobaan. Tunggu 15 menit sebelum mencoba lagi.");
        } else if (err.status === 401) {
          setError("Username atau password salah.");
        } else if (err.status === 400) {
          setError("Format data tidak valid.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Backend tidak dapat dihubungi. Pastikan API berjalan di " + process.env.NEXT_PUBLIC_API_URL);
      }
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
              <h1 className="mt-4 font-display text-xl font-bold">Portal Admin</h1>
              <p className="mt-1 text-sm text-white/70">{siteConfig.fullName}</p>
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
              <label htmlFor="admin-username" className="text-sm font-semibold text-slate-700">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-primary-600 focus:ring-[3px] focus:ring-primary-600/15"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-password" className="text-sm font-semibold text-slate-700">
                Password
              </label>
              <input
                id="admin-password"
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
                  <Key size={18} weight="fill" />
                  Masuk
                </>
              )}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Area terbatas. Akses dicatat dan dibatasi 5 percobaan per 15 menit.
        </p>
      </div>
    </section>
  );
}