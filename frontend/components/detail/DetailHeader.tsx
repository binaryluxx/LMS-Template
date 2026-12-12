import type { ReactNode } from "react";
import Link from "next/link";
import { CaretLeft } from "@/components/icons";
import { Reveal } from "@/components/Reveal";

interface DetailHeaderProps {
  crumb: string;
  backHref: string;
  backLabel: string;
  title: string;
  meta?: ReactNode;
}

export function DetailHeader({ crumb, backHref, backLabel, title, meta }: DetailHeaderProps) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-teal-800 pb-12 pt-32 text-white md:pt-36">
      <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="navy-radial pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="container relative">
        <Reveal>
          <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.16em] text-white/55">
            <Link href="/">Beranda</Link>
            <span className="text-white/30">/</span>
            <span>{crumb}</span>
          </div>
          <Link
            href={backHref}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-lime-400 transition-colors hover:text-lime-300"
          >
            <CaretLeft size={16} weight="bold" />
            {backLabel}
          </Link>
          <h1 className="mt-5 max-w-4xl font-display text-3xl font-bold leading-tight tracking-tight md:text-5xl">
            {title}
          </h1>
          {meta && <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">{meta}</div>}
        </Reveal>
      </div>
    </header>
  );
}