import type { AchievementLevel } from "@/lib/types";

const levelStyles: Record<AchievementLevel, string> = {
  KABUPATEN: "bg-primary-600",
  PROVINSI: "bg-primary-700",
  NASIONAL: "bg-amber-500",
  INTERNASIONAL: "bg-leaf-600",
};

const levelMedalGradient: Record<AchievementLevel, string> = {
  KABUPATEN: "from-[#cd7f32] to-[#b87333]",
  PROVINSI: "from-[#c0c0c0] to-[#a8a8a8]",
  NASIONAL: "from-[#ffd700] to-[#f0c800]",
  INTERNASIONAL: "from-[#ffe88a] to-[#e6bd2f]",
};

export const achievementLevelStyles = levelStyles;
export const achievementMedalStyles = levelMedalGradient;

export function levelLabel(level: string): string {
  const map: Record<string, string> = {
    KABUPATEN: "Kabupaten",
    PROVINSI: "Provinsi",
    NASIONAL: "Nasional",
    INTERNASIONAL: "Internasional",
  };
  return map[level] ?? level;
}