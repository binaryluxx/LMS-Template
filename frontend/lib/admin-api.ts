const API_BASE = process.env.NEXT_PUBLIC_API_URL;

export function apiBase(): string {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_URL belum diatur di frontend/.env.local");
  }
  return API_BASE;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiBase() + path, {
    ...init,
    credentials: "include",
    headers: {
      // FormData wajib dibiarkan: browser yang menulis multipart + boundary.
      ...(init?.body && !(init.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let message = `Terjadi kesalahan (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // body bukan JSON, abaikan
    }
    throw new ApiError(message, res.status);
  }

  return res.json() as Promise<T>;
}

export async function apiLogin(username: string, password: string): Promise<void> {
  await apiFetch<{ ok: boolean }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export async function apiLogout(): Promise<void> {
  await apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export interface AdminMe {
  id: string;
  username: string;
  role: string;
}

export async function apiMe(): Promise<AdminMe> {
  return apiFetch<AdminMe>("/api/auth/me");
}

/** Foto HP bisa 12-108 MP / >10 MB; kecilkan dulu agar upload di HP lancar. */
async function shrinkImage(file: File): Promise<File> {
  // GIF dibiarkan agar animasinya tidak hilang.
  if (file.type === "image/gif") return file;
  const isHeic = /heic|heif/i.test(file.type);
  if (file.size <= 1_500_000 && !isHeic) return file;
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode gagal"));
      el.src = url;
    }).finally(() => URL.revokeObjectURL(url));
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG tidak punya alpha: beri latar putih agar PNG transparan tidak jadi hitam.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    // Browser tidak bisa decode (mis. HEIC tertentu) -> coba file asli.
    return file;
  }
}

/** Upload gambar via multipart; mengembalikan path lokal `/uploads/<file>`. */
export async function apiUploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", await shrinkImage(file));
  const result = await apiFetch<{ url: string }>("/api/admin/uploads", {
    method: "POST",
    body: form,
  });
  return result.url;
}