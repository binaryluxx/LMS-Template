import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import type { FastifyError } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import env from "./env";
import { adminRoutes } from "./routes/admin";
import { attendanceRoutes } from "./routes/attendance";
import { authRoutes } from "./routes/auth";
import { examRoutes } from "./routes/exam";
import { studentRoutes } from "./routes/student";
import { teacherRoutes } from "./routes/teacher";
import {
  publicAchievementRoutes,
  publicGalleryRoutes,
  publicNewsRoutes,
  publicSettingsRoutes,
} from "./routes/public";
import { uploadRoutes } from "./routes/uploads";

export function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "production" ? "info" : "debug",
    },
    trustProxy: true,
  });

  app.register(helmet, {
    contentSecurityPolicy: true,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: { policy: "same-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  });

  // CORS_ORIGIN mendukung beberapa origin dipisah koma,
  // mis. "http://localhost:7777,http://127.0.0.1:7777".
  const allowedOrigins = env.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.register(cors, {
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    // Hanya izinkan metode yang diperlukan, batas request per origin
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    // Preflight cache untuk mengurangi overhead
    maxAge: 86400,
  });

  app.register(cookie);

  app.register(rateLimit, {
    global: false,
    max: 200,
    timeWindow: "1 minute",
    // Body sudah terurai di preHandler, dibutuhkan keyGenerator per username.
    hook: "preHandler",
  });

  app.register(authRoutes);
  app.register(teacherRoutes);
  app.register(studentRoutes);
  app.register(attendanceRoutes);
  app.register(examRoutes);
  app.register(publicNewsRoutes);
  app.register(publicAchievementRoutes);
  app.register(publicGalleryRoutes);
  app.register(publicSettingsRoutes);
  app.register(adminRoutes, { prefix: "/api/admin" });
  app.register(uploadRoutes);

  // Respons admin, absensi, guru, siswa & ujian jangan di-cache (data sensitif / sesi).
  app.addHook("onSend", (request, reply, payload, done) => {
    if (
      request.routeOptions.url?.startsWith("/api/admin") ||
      request.routeOptions.url?.startsWith("/api/attendance") ||
      request.routeOptions.url?.startsWith("/api/teachers") ||
      request.routeOptions.url?.startsWith("/api/students") ||
      request.routeOptions.url?.startsWith("/api/courses") ||
      request.routeOptions.url?.startsWith("/api/exams")
    ) {
      reply.header("Cache-Control", "private, no-store");
    }
    done(null, payload);
  });

  app.setErrorHandler((error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    if (error.validation) {
      return reply.code(400).send({ error: "Data tidak valid", detail: error.validation });
    }
    if (error.code === "FST_ERR_CTP_INVALID_JSON_BODY") {
      return reply.code(400).send({ error: "Body JSON tidak valid" });
    }
    if (error.statusCode === 429) {
      const rateLimitMessage = (error as FastifyError & { error?: string }).error;
      return reply.code(429).send({
        error: rateLimitMessage || "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.",
      });
    }
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: "Permintaan tidak valid" });
    }
    request.log.error(error);
    return reply.code(500).send({ error: "Terjadi kesalahan pada server" });
  });

  return app;
}
