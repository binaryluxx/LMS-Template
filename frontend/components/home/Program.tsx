"use client";

import {
  BookOpenText,
  ClockAfternoon,
  Flask,
  Mosque,
  Translate,
  Trophy,
} from "@/components/icons";
import { Reveal } from "@/components/Reveal";
import { EmptyState } from "@/components/EmptyState";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

const ICONS = {
  book: BookOpenText,
  clock: ClockAfternoon,
  translate: Translate,
  flask: Flask,
  trophy: Trophy,
  mosque: Mosque,
} as const;

export function Program() {
  const settings = useSiteSettings();
  return (
    <section id="program" className="section-padding bg-slate-50">
      <div className="container">
        <Reveal>
          <div className="section-head">
            <span className="section-label">Keunggulan</span>
            <h2 className="section-title">{settings.programTitle}</h2>
            <p className="section-subtitle">{settings.programSubtitle}</p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {settings.programs.length === 0 && (
            <div className="md:col-span-2 lg:col-span-3">
              <EmptyState
                title="Belum ada program"
                description="Tambahkan program unggulan institusi Anda melalui panel admin."
              />
            </div>
          )}
          {settings.programs.map((program, i) => {
            const Icon = ICONS[program.icon as keyof typeof ICONS] ?? BookOpenText;
            return (
              <Reveal key={`${program.title}-${i}`} delay={(i % 3) * 0.08}>
                <article
                  className={`card-lift relative flex min-h-[16rem] flex-col justify-end overflow-hidden rounded-2xl border border-primary-800/10 group ${
                    program.wide ? "lg:col-span-2" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={program.image}
                    alt={program.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                  <div className="grad-overlay absolute inset-0" aria-hidden="true" />
                  <div className="relative z-[2] p-7 text-white">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 bg-white/20 text-xl backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:bg-lime-400 group-hover:text-primary-900">
                      <Icon size={22} weight="fill" />
                    </div>
                    <h3 className="font-display text-lg font-bold">{program.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/80">{program.desc}</p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
