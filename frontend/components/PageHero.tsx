import { Reveal } from "@/components/Reveal";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export function PageHero({ eyebrow, title, subtitle }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-teal-800 pb-14 pt-32 text-white md:pb-16 md:pt-36">
      <div className="hero-pattern pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="navy-radial pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="container relative">
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/55">
            Beranda / {eyebrow}
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight md:text-5xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/75">{subtitle}</p>
          )}
        </Reveal>
      </div>
    </section>
  );
}