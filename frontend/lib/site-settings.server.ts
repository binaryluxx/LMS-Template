import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "./site-settings";

/**
 * Ambil profil sekolah dari API (server-side). Dipakai layout untuk render awal;
 * kegagalan API tidak boleh mematikan situs — kembali ke nilai default.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  const base = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) return DEFAULT_SITE_SETTINGS;
  try {
    const res = await fetch(`${base}/api/settings`, { next: { revalidate: 30 } });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const data = (await res.json()) as Partial<SiteSettings>;
    return { ...DEFAULT_SITE_SETTINGS, ...data };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
