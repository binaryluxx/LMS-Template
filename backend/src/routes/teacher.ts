import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { classes, schedule, subjects, teachers } from "../db/schema";
import { db, dbReady } from "../db/client";
import env from "../env";
import { signTeacherToken, verifyTeacherToken } from "../auth/jwt";
import { hashPassword, verifyPassword } from "../auth/password";
import { requireTeacher, resolveActor } from "../auth/guard";
import { LOGIN_RATE_LIMIT } from "../lib/rate-limit";

const loginSchema = z.object({
  username: z.string().min(3).max(80),
  password: z.string().min(6).max(128),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(6).max(128),
});

const PASSWORD_RATE_LIMIT = {
  max: 10,
  timeWindow: 15 * 60 * 1000,
};

function serializeTeacher(row: {
  id: string;
  name: string;
  nip: string;
  username: string;
  mapelUtama?: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    nip: row.nip,
    username: row.username,
    mapelUtama: row.mapelUtama ?? null,
  };
}

export async function teacherRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    "/api/teachers/login",
    { config: { rateLimit: LOGIN_RATE_LIMIT } },
    async (request, reply) => {
      const parse = loginSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Format data tidak valid" });
      }

      const teacher = await db.query.teachers.findFirst({
        where: eq(teachers.username, parse.data.username),
      });

      if (!teacher || !(await verifyPassword(parse.data.password, teacher.passwordHash))) {
        return reply.code(401).send({ error: "Username atau password salah" });
      }

      const token = signTeacherToken({ teacherId: teacher.id });
      reply.setCookie(env.TEACHER_COOKIE_NAME, token, {
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: "none",
        path: "/",
        maxAge: env.JWT_TTL_SECONDS,
      });

      return reply.send(serializeTeacher(teacher));
    },
  );

  app.post("/api/teachers/logout", async (_request, reply) => {
    reply.clearCookie(env.TEACHER_COOKIE_NAME, { path: "/" });
    return reply.send({ ok: true });
  });

  app.post(
    "/api/teachers/password",
    { preHandler: requireTeacher, config: { rateLimit: PASSWORD_RATE_LIMIT } },
    async (request, reply) => {
      const parse = passwordSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Password baru minimal 6 karakter" });
      }
      const teacherId = request.teacher?.teacherId;
      if (!teacherId) return reply.code(401).send({ error: "Unauthorized" });

      const teacher = await db.query.teachers.findFirst({ where: eq(teachers.id, teacherId) });
      if (!teacher) return reply.code(401).send({ error: "Unauthorized" });

      if (!(await verifyPassword(parse.data.currentPassword, teacher.passwordHash))) {
        return reply.code(403).send({ error: "Password saat ini salah" });
      }
      if (parse.data.currentPassword === parse.data.newPassword) {
        return reply.code(400).send({ error: "Password baru harus berbeda dari password lama" });
      }

      await db
        .update(teachers)
        .set({
          passwordHash: await hashPassword(parse.data.newPassword),
          passwordPlain: parse.data.newPassword,
        })
        .where(eq(teachers.id, teacherId));

      return reply.send({ ok: true });
    },
  );

  app.get(
    "/api/teachers/me/schedule",
    { preHandler: requireTeacher },
    async (request, reply) => {
      await dbReady;
      const teacherId = request.teacher?.teacherId;
      if (!teacherId) return reply.code(401).send({ error: "Unauthorized" });

      const rows = await db
        .select({
          id: schedule.id,
          kind: schedule.kind,
          label: schedule.label,
          day: schedule.day,
          jamKe: schedule.jamKe,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          kelas: classes.name,
          mapel: subjects.name,
        })
        .from(schedule)
        .leftJoin(classes, eq(schedule.classId, classes.id))
        .leftJoin(subjects, eq(schedule.subjectId, subjects.id))
        .where(eq(schedule.teacherId, teacherId))
        .orderBy(schedule.day, schedule.jamKe);

      return reply.send({
        items: rows.map((row) => ({
          id: row.id,
          kind: row.kind,
          day: row.day,
          jamKe: row.jamKe,
          startTime: row.startTime,
          endTime: row.endTime,
          kelas: row.kelas ?? "-",
          mapel:
            row.kind === "EKSKUL" || row.kind === "PENDAMPINGAN"
              ? row.label || row.kind
              : row.mapel ?? row.label ?? "Lainnya",
        })),
      });
    },
  );

  /* Daftar guru untuk memilih pengampu mapel (hanya admin yang butuh). */
  app.get("/api/teachers", async (request, reply) => {
    const actor = resolveActor(request);
    if (actor?.role !== "admin") {
      return reply.code(403).send({ error: "Khusus admin" });
    }
    const rows = await db
      .select({ id: teachers.id, name: teachers.name })
      .from(teachers)
      .orderBy(teachers.name);
    return reply.send({ items: rows });
  });

  app.get("/api/teachers/me", async (request, reply) => {
    const token = request.cookies[env.TEACHER_COOKIE_NAME];
    if (!token) {
      return reply.code(401).send({ error: "Unauthorized" });
    }
    try {
      const payload = verifyTeacherToken(token);
      const teacher = await db.query.teachers.findFirst({
        where: eq(teachers.id, payload.teacherId),
      });
      if (!teacher) {
        return reply.code(401).send({ error: "Unauthorized" });
      }
      return reply.send(serializeTeacher(teacher));
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });
}