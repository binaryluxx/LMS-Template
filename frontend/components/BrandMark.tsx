import { siteConfig } from "@/lib/site";

/** Monogram teks dari nama aplikasi — tanpa file logo. */
export function BrandMark({ className = "h-11 w-11 text-sm" }: { className?: string }) {
  const words = siteConfig.shortName.trim().split(/\s+/);
  const initials =
    words.length === 1 && words[0].length <= 4
      ? words[0].toUpperCase()
      : words.map((word) => word[0]).join("").slice(0, 3).toUpperCase() || "LMS";

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl bg-lime-400 font-display font-extrabold tracking-tight text-primary-900 ${className}`}
    >
      {initials}
    </span>
  );
}
