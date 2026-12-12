import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarBlank, User } from "@/components/icons";
import { formatDate } from "@/lib/format";
import type { Achievement } from "@/lib/types";
import { achievementLevelStyles, levelLabel } from "@/components/level";

export function AchievementCard({ achievement }: { achievement: Achievement }) {
  const levelClass = achievementLevelStyles[achievement.level];

  return (
    <article className="card-lift flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Link href={`/prestasi/${achievement.slug}`} className="img-zoom relative block aspect-[16/10]">
        <Image
          src={achievement.imageUrl}
          alt={achievement.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <span className={`tag-pill ${levelClass}`}>{levelLabel(achievement.level)}</span>
        <h3 className="mt-3 font-display text-lg font-bold leading-snug text-primary-900">
          <Link href={`/prestasi/${achievement.slug}`} className="transition-colors duration-200 hover:text-primary-600">
            {achievement.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <User size={14} weight="fill" />
          {achievement.studentName}
        </p>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
          {achievement.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <CalendarBlank size={14} weight="fill" />
            {formatDate(achievement.date)}
          </span>
          <Link
            href={`/prestasi/${achievement.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 transition-all duration-200 hover:gap-2.5 hover:text-primary-400"
          >
            Selengkapnya <ArrowRight size={16} weight="bold" />
          </Link>
        </div>
      </div>
    </article>
  );
}