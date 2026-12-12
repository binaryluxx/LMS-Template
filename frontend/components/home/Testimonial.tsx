"use client";

import { Reveal } from "@/components/Reveal";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function Testimonial() {
  const { testimonial } = useSiteSettings();
  if (!testimonial.quote.trim()) return null;
  return (
    <section className="section-padding bg-slate-50">
      <div className="container">
        <Reveal>
          <blockquote className="mx-auto max-w-3xl text-center">
            <span className="block font-serif text-6xl leading-none text-primary-600/30">
              &ldquo;
            </span>
            <p className="text-lg font-medium italic leading-[1.8] text-slate-700 md:text-xl">
              {testimonial.quote}
            </p>
            <footer className="mt-6 flex flex-col items-center gap-1">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 font-display text-lg font-bold text-white">
                {initialsOf(testimonial.name)}
              </span>
              <span className="mt-2 font-display font-bold text-primary-900">
                {testimonial.name}
              </span>
              <span className="text-sm text-slate-400">{testimonial.role}</span>
            </footer>
          </blockquote>
        </Reveal>
      </div>
    </section>
  );
}
