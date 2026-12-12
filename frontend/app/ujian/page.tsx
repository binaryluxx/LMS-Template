import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenText, ChalkboardTeacher, UsersThree, ArrowRight, ShieldCheck } from "@/components/icons";
import { UjianSessionRedirect } from "@/components/ujian/UjianSessionRedirect";
import { BrandMark } from "@/components/BrandMark";

export const metadata: Metadata = {
  title: "Portal Ujian",
  description: "Sistem ujian online dengan timer server, anti-cheat, dan penilaian otomatis.",
};

export default function UjianLandingPage() {
  return (
    <section className="min-h-[100dvh] bg-slate-100">
      <UjianSessionRedirect />
      <div className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 pt-[72px]">
        <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container relative flex flex-col items-center px-4 py-16 text-center text-white sm:py-24">
          <BrandMark className="h-16 w-16 text-lg" />
          <h1 className="mt-5 font-display text-2xl font-bold sm:text-4xl">Portal Ujian Online</h1>
          <p className="mt-3 max-w-xl text-sm text-white/75 sm:text-base">
            Kerjakan ujian, ulangan harian, dan kuis secara digital. Nilai dihitung otomatis dan
            transparan. Pilih peran Anda untuk masuk.
          </p>

          <div className="mt-10 grid w-full max-w-2xl gap-4 sm:grid-cols-2">
            <Link
              href="/ujian/login/siswa"
              className="group flex flex-col items-start gap-3 rounded-2xl bg-white p-6 text-left text-primary-900 shadow-[0_20px_50px_rgba(1,51,153,0.35)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_26px_60px_rgba(1,51,153,0.45)]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-900 text-lime-400">
                <UsersThree size={26} weight="fill" />
              </span>
              <span>
                <span className="block font-display text-lg font-bold">Login Siswa</span>
                <span className="mt-1 block text-xs text-slate-500">
                  Masuk untuk mengerjakan ujian dan melihat hasil nilai Anda.
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 group-hover:underline">
                Masuk sebagai siswa <ArrowRight size={15} weight="bold" />
              </span>
            </Link>

            <Link
              href="/ujian/login/guru"
              className="group flex flex-col items-start gap-3 rounded-2xl bg-white p-6 text-left text-primary-900 shadow-[0_20px_50px_rgba(1,51,153,0.35)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_26px_60px_rgba(1,51,153,0.45)]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-900 text-lime-400">
                <ChalkboardTeacher size={26} weight="fill" />
              </span>
              <span>
                <span className="block font-display text-lg font-bold">Login Guru</span>
                <span className="mt-1 block text-xs text-slate-500">
                  Kelola mapel, ujian, soal, dan koreksi essay. Akun sama dengan Absensi Guru.
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 group-hover:underline">
                Masuk sebagai guru <ArrowRight size={15} weight="bold" />
              </span>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <BookOpenText size={14} weight="fill" /> Ujian Pilihan Ganda & Essay
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} weight="fill" /> Anti-Cheat & Timer Server
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersThree size={14} weight="fill" /> Satu Akun Satu Perangkat
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
