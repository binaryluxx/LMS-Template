import Link from "next/link";
import { CalendarBlank, Medal, User } from "@/components/icons";
import { formatDate } from "@/lib/format";
import type { Achievement, AchievementLevel } from "@/lib/types";
import { levelLabel, achievementMedalStyles, achievementLevelStyles } from "@/components/level";

function MedalChip({ level }: { level: AchievementLevel }) {
  return (
    <div
      className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br ${achievementMedalStyles[level]} text-white shadow-[0_6px_18px_rgba(0,0,0,0.25)]`}
    >
      <Medal size={24} weight="fill" />
    </div>
  );
}

export function AchievementCarouselCard({ achievement }: { achievement: Achievement }) {
  return (
    <Link
      href={`/prestasi/${achievement.slug}`}
      className="group w-[300px] shrink-0 snap-start rounded-2xl border border-white/10 bg-white/[0.06] p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-lime-400/30"
    >
      <MedalChip level={achievement.level} />
      <h4 className="font-display text-base font-bold leading-snug text-white">
        {achievement.title}
      </h4>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-white/65">
        <User size={13} weight="fill" />
        {achievement.studentName}
      </p>
      <p className="mt-1 text-xs text-white/50">{levelLabel(achievement.level)}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs text-white/50">
          <CalendarBlank size={13} weight="fill" />
          {formatDate(achievement.date)}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold text-white ${achievementLevelStyles[achievement.level]}`}
        >
          {achievement.level}
        </span>
      </div>
    </Link>
  );
}