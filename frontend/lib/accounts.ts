import { apiBase } from "@/lib/admin-api";

export class AccountExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccountExportError";
  }
}

/** Unduh daftar akun (username + password awal) sebagai XLSX. Admin only. */
export async function downloadAccountsXlsx(jenis: "guru" | "siswa"): Promise<void> {
  const url = new URL(apiBase() + "/api/admin/accounts/export");
  url.searchParams.set("jenis", jenis);
  const res = await fetch(url.toString(), { credentials: "include" });
  if (!res.ok) {
    let message = `Terjadi kesalahan (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // body bukan JSON
    }
    throw new AccountExportError(message);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = `akun-${jenis}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
