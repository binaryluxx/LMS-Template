export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateShort(iso: string): string {
  return formatDate(iso, { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function getYear(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : String(date.getFullYear());
}

export function levelLabel(level: string): string {
  const map: Record<string, string> = {
    KABUPATEN: "Kabupaten",
    PROVINSI: "Provinsi",
    NASIONAL: "Nasional",
    INTERNASIONAL: "Internasional",
  };
  return map[level] ?? level;
}

/** Daftar gambar lengkap dengan fallback ke gambar sampul untuk data lama. */
export function mediaImages(images: string[] | undefined, imageUrl: string): string[] {
  return images && images.length > 0 ? images : [imageUrl];
}

export function cleanTitle(title: string): string {
  return title;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function createdAtFrom(dateParts: [number, number, number]): string {
  const [y, m, d] = dateParts;
  return new Date(y, m - 1, d, 9, 0, 0).toISOString();
}