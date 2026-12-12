import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { imageSize } from "image-size";

export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads"));

export const UPLOAD_MAX_BYTES = 10 * 1024 * 1024; // 10 MB (ditingkat untuk request besar)
const MAX_DIMENSION = 16384; // px per sisi (ditingkat untuk gambar besar)
const MAX_PIXELS = 100_000_000; // 100 MP, cegah decompression bomb namun lebih fleksibel

/** Format gambar yang diizinkan: signature magic bytes + ekstensi + MIME. */
const FORMATS = {
  jpg: { mime: "image/jpeg", signature: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: {
    mime: "image/png",
    signature: (b: Buffer) =>
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  webp: {
    mime: "image/webp",
    signature: (b: Buffer) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
  gif: { mime: "image/gif", signature: (b: Buffer) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 },
  avif: {
    mime: "image/avif",
    signature: (b: Buffer) =>
      b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69 && b[11] === 0x66,
  },
} as const;

type ImageExt = keyof typeof FORMATS;

/**
 * Validasi ketat isi file gambar: signature magic bytes (bukan ekstensi/MIME
 * yang bisa dipalsukan) + dimensi aman (anti decompression bomb). SVG dan
 * format lain ditolak karena bisa menyisipkan script (XSS / backdoor).
 */
export function inspectImageBuffer(buffer: Buffer): { ext: ImageExt; mime: string; width: number; height: number } {
  if (buffer.length > UPLOAD_MAX_BYTES) {
    throw new Error(`Ukuran maksimal ${UPLOAD_MAX_BYTES / 1024 / 1024} MB.`);
  }
  if (buffer.length < 16) {
    throw new Error("File tidak valid (terlalu kecil).");
  }

  let ext: ImageExt | null = null;
  for (const key of Object.keys(FORMATS) as ImageExt[]) {
    if (FORMATS[key].signature(buffer)) {
      ext = key;
      break;
    }
  }
  if (!ext) {
    throw new Error("Tipe file tidak diizinkan. Hanya JPG, PNG, WEBP, GIF, atau AVIF.");
  }

  let size: { width?: number; height?: number } = {};
  try {
    size = imageSize(buffer);
  } catch {
    throw new Error("Gambar korup atau tidak dapat dibaca.");
  }
  const { width, height } = size;
  if (!width || !height) {
    throw new Error("Gambar korup atau tidak dapat dibaca.");
  }
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new Error(`Dimensi gambar melebihi ${MAX_DIMENSION}px per sisi.`);
  }
  if (width * height > MAX_PIXELS) {
    throw new Error("Resolusi gambar terlalu besar.");
  }

  return { ext, mime: FORMATS[ext].mime, width, height };
}

/** Nama file acak, tanpa masukan pengguna (anti path traversal / spoof). */
export function randomUploadName(ext: ImageExt): string {
  return `${Date.now().toString(36)}-${randomUUID().replaceAll("-", "").slice(0, 16)}.${ext}`;
}

export async function saveUpload(buffer: Buffer, ext: ImageExt): Promise<string> {
  const name = randomUploadName(ext);
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(path.join(UPLOADS_DIR, name), buffer, { flag: "wx" });
  return name;
}

/** Host gambar eksternal yang diizinkan (sinkron dengan next.config.ts frontend). */
export const ALLOWED_IMAGE_HOSTS = [
  "picsum.photos",
  "fastly.picsum.photos",
  "images.unsplash.com",
  "encrypted-tbn0.gstatic.com",
  "lh3.googleusercontent.com",
] as const;

export const UPLOADED_PATH_RE = /^\/uploads\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:jpg|jpeg|png|webp|gif|avif)$/;

export const LOCAL_ASSET_PATH_RE = /^\/images\/[a-z0-9][a-z0-9-]*\.(?:png|jpe?g|webp|gif|avif)$/;

/** Gambar pengganti bila admin tidak mengisi gambar sama sekali. */
export const DEFAULT_IMAGE_URL = "/images/placeholder.png";

/**
 * URL gambar yang aman: hasil upload lokal (`/uploads/…`), aset statis
 * frontend (`/images/…`), atau host eksternal whitelist via HTTPS.
 */
export const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "URL gambar wajib diisi")
  .max(600)
  .refine((value) => {
    if (value.startsWith("/uploads/")) return UPLOADED_PATH_RE.test(value);
    if (value.startsWith("/images/")) return LOCAL_ASSET_PATH_RE.test(value);
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return false;
    }
    if (parsed.protocol !== "https:") return false;
    return ALLOWED_IMAGE_HOSTS.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
  }, "URL gambar tidak diizinkan. Gunakan upload gambar atau host yang telah disetujui.");

/**
 * Konsistensi antara `imageUrl` (sampul) dan `images` (daftar lengkap):
 * sampul selalu gambar pertama; bila tidak ada gambar sama sekali,
 * digunakan placeholder default.
 */
export function resolveImages(
  imageUrl: string | undefined,
  images?: string[] | null,
): { imageUrl: string; images: string[] } {
  const list =
    images && images.length > 0 ? images : imageUrl && imageUrl.length > 0 ? [imageUrl] : [DEFAULT_IMAGE_URL];
  return { imageUrl: list[0] ?? DEFAULT_IMAGE_URL, images: list };
}