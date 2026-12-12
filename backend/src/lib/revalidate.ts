import env from "../env";

/**
 * Panggil endpoint revalidasi ISR di frontend (app/api/revalidate) supaya
 * halaman yang dipublikasikan ikut ter-refresh saat data berubah.
 */
export async function notifyRevalidation(paths: string[]): Promise<void> {
  if (!env.REVALIDATE_URL || !env.REVALIDATE_TOKEN) return;
  if (paths.length === 0) return;

  const url = new URL(env.REVALIDATE_URL);
  url.searchParams.set("token", env.REVALIDATE_TOKEN);
  for (const path of paths) {
    url.searchParams.append("path", path);
  }

  try {
    await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (error) {
     
    console.warn("[revalidate] Panggilan revalidasi gagal:", error instanceof Error ? error.message : error);
  }
}