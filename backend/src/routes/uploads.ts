import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import { requireTeacherOrAdmin } from "../auth/guard";
import { inspectImageBuffer, saveUpload, UPLOAD_MAX_BYTES, UPLOADS_DIR } from "../lib/upload";

const SAFE_FILE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:jpg|jpeg|png|webp|gif|avif)$/;

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

export async function uploadRoutes(app: FastifyInstance): Promise<void> {
  await app.register(multipart, {
    limits: {
      files: 1,
      fileSize: UPLOAD_MAX_BYTES,
    },
  });

  // Upload gambar: WAJIB login guru/admin + rate limit per IP.
  app.post(
    "/api/admin/uploads",
    {
      preHandler: requireTeacherOrAdmin,
      config: { rateLimit: { max: 60, timeWindow: "15 minutes" } },
    },
    async (request, reply) => {
      const file = await request.file();
      if (!file) {
        return reply.code(400).send({ error: "Field 'file' (gambar) wajib dikirim." });
      }

      let buffer: Buffer;
      try {
        buffer = await file.toBuffer();
      } catch (error) {
        const msg = error instanceof Error ? error.message : "";
        if (msg.includes("RequestFileTooLargeError") || msg.toLowerCase().includes("filetoo large")) {
          return reply.code(413).send({ error: `Ukuran gambar maksimal ${UPLOAD_MAX_BYTES / 1024 / 1024} MB.` });
        }
        return reply.code(400).send({ error: "File tidak dapat dibaca." });
      }

      let name: string;
      try {
        const { ext } = inspectImageBuffer(buffer);
        name = await saveUpload(buffer, ext);
      } catch (error) {
        const msg = error instanceof Error ? error.message : "File tidak valid.";
        return reply.code(400).send({ error: msg });
      }

      return reply.code(201).send({ url: `/uploads/${name}` });
    },
  );

  // Penyajian file upload (publik). Nama file dibatasi regex acak dari server,
  // sehingga traversal path mustahil; hanya ekstensi gambar whitelist.
  app.get("/uploads/:name", async (request, reply) => {
    const { name } = request.params as { name: string };
    if (!SAFE_FILE_RE.test(name)) {
      return reply.code(404).send({ error: "File tidak ditemukan" });
    }

    const filePath = path.join(UPLOADS_DIR, name);
    if (!filePath.startsWith(UPLOADS_DIR)) {
      return reply.code(404).send({ error: "File tidak ditemukan" });
    }

    let info;
    try {
      info = await stat(filePath);
    } catch {
      return reply.code(404).send({ error: "File tidak ditemukan" });
    }
    if (!info.isFile()) {
      return reply.code(404).send({ error: "File tidak ditemukan" });
    }

    const ext = name.split(".").pop() ?? "";
    return reply
      .header("Content-Type", MIME_BY_EXT[ext] ?? "application/octet-stream")
      .header("Cache-Control", "public, max-age=31536000, immutable")
      .send(createReadStream(filePath));
  });
}