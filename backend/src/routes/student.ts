import type { FastifyInstance } from "fastify";
import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { users } from "../db/schema";
import { db } from "../db/client";
import env from "../env";
import { signStudentToken, verifyStudentToken } from "../auth/jwt";
import { hashPassword, verifyPassword } from "../auth/password";
import { requireStudent } from "../auth/guard";
import { LOGIN_RATE_LIMIT } from "../lib/rate-limit";

const loginSchema = z.object({
  // Login bukan pendaftaran: terima input pendek apa adanya supaya salah ketik
  // dibalas 401 "Username atau password salah", bukan 400 "Format data tidak valid".
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(128),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(6).max(128),
});

const PASSWORD_RATE_LIMIT = {
  max: 10,
  timeWindow: 15 * 60 * 1000,
};

function serializeUser(row: { id: string; name: string; username: string; kelas: string; role: string }) {
  return { id: row.id, name: row.name, username: row.username, kelas: row.kelas, role: row.role };
}

export async function studentRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    "/api/students/login",
    { config: { rateLimit: LOGIN_RATE_LIMIT } },
    async (request, reply) => {
      const parse = loginSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Format data tidak valid" });
      }

      // Siswa boleh login dengan username, NIS, atau NISN (tiga angka yang
      // sering tertukar di rapor/daftar siswa), tanpa membedakan huruf besar/kecil.
      const identifier = parse.data.username.trim();
      const user = await db.query.users.findFirst({
        where: or(
          sql`lower(${users.username}) = ${identifier.toLowerCase()}`,
          eq(users.nis, identifier),
          eq(users.nisn, identifier),
        ),
      });

      if (!user || !(await verifyPassword(parse.data.password, user.passwordHash))) {
        return reply.code(401).send({ error: "Username atau password salah" });
      }

      const token = signStudentToken({ userId: user.id });
      reply.setCookie(env.STUDENT_COOKIE_NAME, token, {
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: "none",
        path: "/",
        maxAge: env.JWT_TTL_SECONDS,
      });

      return reply.send(serializeUser(user));
    },
  );

  app.post("/api/students/logout", async (_request, reply) => {
    reply.clearCookie(env.STUDENT_COOKIE_NAME, { path: "/" });
    return reply.send({ ok: true });
  });

  app.post(
    "/api/students/password",
    { preHandler: requireStudent, config: { rateLimit: PASSWORD_RATE_LIMIT } },
    async (request, reply) => {
      const parse = passwordSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Password baru minimal 6 karakter" });
      }
      const userId = request.student?.userId;
      if (!userId) return reply.code(401).send({ error: "Unauthorized" });

      const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
      if (!user) return reply.code(401).send({ error: "Unauthorized" });

      if (!(await verifyPassword(parse.data.currentPassword, user.passwordHash))) {
        return reply.code(403).send({ error: "Password saat ini salah" });
      }
      if (parse.data.currentPassword === parse.data.newPassword) {
        return reply.code(400).send({ error: "Password baru harus berbeda dari password lama" });
      }

      await db
        .update(users)
        .set({
          passwordHash: await hashPassword(parse.data.newPassword),
          passwordPlain: parse.data.newPassword,
        })
        .where(eq(users.id, userId));

      return reply.send({ ok: true });
    },
  );

  app.get("/api/students/me", async (request, reply) => {
    const token = request.cookies[env.STUDENT_COOKIE_NAME];
    if (!token) {
      return reply.code(401).send({ error: "Unauthorized" });
    }
    try {
      const payload = verifyStudentToken(token);
      const user = await db.query.users.findFirst({
        where: eq(users.id, payload.userId),
      });
      if (!user) {
        return reply.code(401).send({ error: "Unauthorized" });
      }
      return reply.send(serializeUser(user));
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });
}
