import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  ChalkboardTeacher,
  CheckCircle,
  ListChecks,
} from "@/components/icons";
import { Reveal } from "@/components/Reveal";

const modules = [
  {
    icon: BookOpenText,
    title: "Materi & Konten",
    desc: "Berita, prestasi, galeri, dan profil institusi.",
  },
  {
    icon: ListChecks,
    title: "Ujian Online",
    desc: "PG & essay, timer server, anti-cheat, nilai otomatis.",
  },
  {
    icon: ChalkboardTeacher,
    title: "Absensi Guru",
    desc: "Selfie, geofence, dan rekap kehadiran.",
  },
];

export function Hero() {
  return (
    <section
      id="beranda"
      className="relative flex min-h-[100dvh] items-center overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-teal-800 pb-12 pt-28 md:pt-40"
    >
      <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="navy-radial pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="container relative grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="text-center lg:text-left">
          <Reveal>
            <span className="eyebrow-pill">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-leaf-400" />
              Template LMS open source
            </span>
          </Reveal>

          <Reveal delay={0.1}>
            <h1 className="mt-5 font-display text-[clamp(2rem,5vw,3.25rem)] font-bold leading-[1.08] tracking-tight text-white">
              Satu platform untuk <span className="text-lime-400">belajar</span>,{" "}
              <span className="text-primary-400">ujian</span> &amp; absensi.
            </h1>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mx-auto mt-5 max-w-[50ch] text-base leading-relaxed text-white/85 lg:mx-0 lg:text-lg">
              Website publik, LMS, ujian online, dan presensi guru dalam satu template.
              Konten dibiarkan kosong agar Anda mulai dari nol — login demo dan panel admin
              sudah siap dipakai.
            </p>
          </Reveal>

          <Reveal delay={0.3}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
              <Link href="/#profil" className="btn btn--primary">
                Jelajahi Fitur <ArrowRight size={18} weight="bold" />
              </Link>
              <Link href="/ujian" className="btn btn--outline">
                Coba Portal Ujian
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="relative">
            <div className="rounded-2xl border border-white/10 bg-primary-800/80 p-6 shadow-[0_24px_60px_rgba(1,51,153,0.35)] backdrop-blur-md sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-white/50">
                    LMS Dashboard
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-white">
                    Semua modul, satu panel.
                  </p>
                </div>
                <span className="rounded-full border border-lime-400/30 bg-lime-400/10 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-lime-300">
                  Ready
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                {modules.map(({ icon: Icon, title, desc }) => (
                  <div
                    key={title}
                    className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-lime-400/15 text-lime-300">
                      <Icon size={21} weight="fill" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-white">{title}</p>
                      <p className="text-xs leading-relaxed text-white/60">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-2.5 border-t border-white/10 pt-5 text-xs text-white/60">
                <CheckCircle size={18} weight="fill" className="text-lime-400" />
                Siap dikustomisasi — ganti nama, warna, dan konten.
              </div>
            </div>
            <div
              className="pointer-events-none absolute -bottom-5 left-1/2 h-10 w-[70%] -translate-x-1/2 rounded-full bg-primary-400/30 blur-2xl"
              aria-hidden="true"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
