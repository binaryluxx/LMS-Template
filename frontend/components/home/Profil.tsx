"use client";

import { Reveal } from "@/components/Reveal";
import { CountUp } from "@/components/CountUp";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

export function Profil() {
  const settings = useSiteSettings();
  const stats = [
    { value: settings.siswa, suffix: "+", label: "Siswa Aktif" },
    { value: settings.pendidik, suffix: "+", label: "Tenaga Pendidik" },
    { value: settings.tahunBerdiri, suffix: " th", label: "Tahun Berdiri" },
    { value: settings.prestasi, suffix: "+", label: "Prestasi Diraih" },
  ];
  const paragraphs = settings.profileText.split("\n\n").filter((p) => p.trim().length > 0);
  const hasStats = stats.some((stat) => stat.value > 0);
  return (
    <section id="profil" className="section-padding">
      <div className="container">
        <Reveal>
          <div className="section-head">
            <span className="section-label">Tentang</span>
            <h2 className="section-title">Profil Institusi</h2>
            <p className="section-subtitle">
              Ruang untuk menceritakan identitas, visi, dan misi institusi Anda. Semua teks
              dapat diubah dari panel admin.
            </p>
          </div>
        </Reveal>

        <div className="grid items-start gap-10 lg:grid-cols-2">
          <Reveal>
            <div>
              <h3 className="mb-4 font-display text-xl font-bold text-primary-900">
                Profil Singkat
              </h3>
              <div className="space-y-4 text-[0.95rem] leading-[1.8] text-slate-600">
                {paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8">
              <h4 className="flex items-center gap-2.5 font-display text-lg font-bold text-primary-800">
                <span className="h-2 w-2 rounded-full bg-leaf-400" />
                Visi
              </h4>
              <p className="mt-2 text-[0.925rem] leading-relaxed text-slate-600">
                Menjadi platform pembelajaran digital yang mudah digunakan, aman, dan
                mendukung institusi pendidikan berkembang.
              </p>

              <div className="my-6 h-px w-full bg-slate-200" />

              <h4 className="flex items-center gap-2.5 font-display text-lg font-bold text-primary-800">
                <span className="h-2 w-2 rounded-full bg-leaf-400" />
                Misi
              </h4>
              <ul className="mt-3 space-y-2.5 text-[0.925rem] leading-relaxed text-slate-600">
                {[
                  "Menyediakan pengalaman belajar yang terstruktur dan mudah diakses",
                  "Mendukung guru mengelola materi, ujian, dan absensi dalam satu tempat",
                  "Menjaga keamanan data serta transparansi penilaian",
                  "Membangun kebiasaan digital yang sehat dan produktif",
                  "Terbuka untuk dikustomisasi sesuai kebutuhan institusi",
                ].map((item) => (
                  <li key={item} className="relative pl-5">
                    <span className="absolute left-0 top-[0.6em] h-1.5 w-1.5 rounded-full bg-primary-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        {hasStats && (
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {stats.map((stat, i) => (
              <Reveal key={stat.label} delay={i * 0.08}>
                <div className="card-lift relative overflow-hidden rounded-xl border border-slate-200 bg-white px-4 py-7 text-center">
                  <span className="absolute inset-x-0 top-0 h-[3.5px] bg-gradient-to-r from-primary-600 to-primary-400" />
                  <p className="font-display text-[2rem] font-extrabold leading-none text-primary-900">
                    <CountUp target={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="mt-2 text-[0.825rem] font-semibold text-slate-600">{stat.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}