import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { admins } from "../db/schema";
import { db } from "../db/client";
import env from "../env";
import { signAccessToken, verifyAccessToken } from "../auth/jwt";
import { hashPassword, verifyPassword } from "../auth/password";
import { requireAdmin } from "../auth/guard";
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

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/health", async () => ({ ok: true }));

  app.post(
    "/api/auth/login",
    { config: { rateLimit: LOGIN_RATE_LIMIT } },
    async (request, reply) => {
      const parse = loginSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Format data tidak valid" });
      }

      const admin = await db.query.admins.findFirst({
        where: and(eq(admins.username, parse.data.username)),
      });

      if (!admin || !(await verifyPassword(parse.data.password, admin.passwordHash))) {
        return reply.code(401).send({ error: "Username atau password salah" });
      }

      const payload = signAccessToken({ adminId: admin.id, role: admin.role });
      reply.setCookie(env.COOKIE_NAME, payload, {
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: "none",
        path: "/",
        maxAge: env.JWT_TTL_SECONDS,
      });

      return reply.send({ ok: true });
    },
  );

  app.post("/api/auth/logout", async (_request, reply) => {
    reply.clearCookie(env.COOKIE_NAME, { path: "/" });
    return reply.send({ ok: true });
  });

  app.post(
    "/api/auth/password",
    { preHandler: requireAdmin, config: { rateLimit: PASSWORD_RATE_LIMIT } },
    async (request, reply) => {
      const parse = passwordSchema.safeParse(request.body);
      if (!parse.success) {
        return reply.code(400).send({ error: "Password baru minimal 6 karakter" });
      }
      const adminId = request.admin?.adminId;
      if (!adminId) return reply.code(401).send({ error: "Unauthorized" });

      const admin = await db.query.admins.findFirst({ where: eq(admins.id, adminId) });
      if (!admin) return reply.code(401).send({ error: "Unauthorized" });

      if (!(await verifyPassword(parse.data.currentPassword, admin.passwordHash))) {
        return reply.code(403).send({ error: "Password saat ini salah" });
      }
      if (parse.data.currentPassword === parse.data.newPassword) {
        return reply.code(400).send({ error: "Password baru harus berbeda dari password lama" });
      }

      await db
        .update(admins)
        .set({ passwordHash: await hashPassword(parse.data.newPassword) })
        .where(eq(admins.id, adminId));

      return reply.send({ ok: true });
    },
  );

  app.get("/api/auth/me", async (request, reply) => {
    const token = request.cookies[env.COOKIE_NAME];
    if (!token) {
      return reply.code(401).send({ error: "Unauthorized" });
    }
    try {
      const payload = verifyAccessToken(token);
      const admin = await db.query.admins.findFirst({
        where: eq(admins.id, payload.adminId),
      });
      if (!admin) {
        return reply.code(401).send({ error: "Unauthorized" });
      }
      return reply.send({ id: admin.id, username: admin.username, role: admin.role });
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });
}