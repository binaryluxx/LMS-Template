import type { FastifyReply, FastifyRequest } from "fastify";
import env from "../env";
import { verifyAccessToken, verifyStudentToken, verifyTeacherToken } from "./jwt";

declare module "fastify" {
  interface FastifyRequest {
    admin?: { adminId: string; role: string };
    teacher?: { teacherId: string };
    student?: { userId: string };
  }
}

export async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply | undefined> {
  const token = request.cookies[env.COOKIE_NAME];
  if (!token) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  try {
    request.admin = verifyAccessToken(token);
    return undefined;
  } catch {
    return reply.code(401).send({ error: "Unauthorized" });
  }
}

export async function requireTeacher(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply | undefined> {
  const token = request.cookies[env.TEACHER_COOKIE_NAME];
  if (!token) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  try {
    request.teacher = verifyTeacherToken(token);
    return undefined;
  } catch {
    return reply.code(401).send({ error: "Unauthorized" });
  }
}

export async function requireStudent(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply | undefined> {
  const token = request.cookies[env.STUDENT_COOKIE_NAME];
  if (!token) {
    return reply.code(401).send({ error: "Unauthorized" });
  }
  try {
    request.student = verifyStudentToken(token);
    return undefined;
  } catch {
    return reply.code(401).send({ error: "Unauthorized" });
  }
}

/** Guru ATAU admin; kedua sesi boleh lewat. Yang cocok diisi di request. */
export async function requireTeacherOrAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<FastifyReply | undefined> {
  const adminToken = request.cookies[env.COOKIE_NAME];
  if (adminToken) {
    try {
      request.admin = verifyAccessToken(adminToken);
      return undefined;
    } catch {
      // lanjut cek sesi guru
    }
  }
  const teacherToken = request.cookies[env.TEACHER_COOKIE_NAME];
  if (teacherToken) {
    try {
      request.teacher = verifyTeacherToken(teacherToken);
      return undefined;
    } catch {
      // lanjut ke penolakan
    }
  }
  return reply.code(401).send({ error: "Unauthorized" });
}

export type Actor =
  | { role: "admin"; adminId: string }
  | { role: "teacher"; teacherId: string }
  | { role: "student"; studentId: string }
  | null;

/**
 * Resolver RBAC terpusat: menentukan aktor dari cookie sesi manapun.
 * Prioritas: admin > guru > siswa.
 */
export function resolveActor(request: FastifyRequest): Actor {
  const adminToken = request.cookies[env.COOKIE_NAME];
  if (adminToken) {
    try {
      const payload = verifyAccessToken(adminToken);
      return { role: "admin", adminId: payload.adminId };
    } catch {
      // token rusak, coba sesi lain
    }
  }
  const teacherToken = request.cookies[env.TEACHER_COOKIE_NAME];
  if (teacherToken) {
    try {
      const payload = verifyTeacherToken(teacherToken);
      return { role: "teacher", teacherId: payload.teacherId };
    } catch {
      // token rusak, coba sesi lain
    }
  }
  const studentToken = request.cookies[env.STUDENT_COOKIE_NAME];
  if (studentToken) {
    try {
      const payload = verifyStudentToken(studentToken);
      return { role: "student", studentId: payload.userId };
    } catch {
      // token rusak
    }
  }
  return null;
}

/** Wajib login (role apapun). Mengirim 401 bila tidak ada sesi, lalu undefined. */
export function requireActor(
  request: FastifyRequest,
  reply: FastifyReply,
): Actor | undefined {
  const actor = resolveActor(request);
  if (!actor) {
    reply.code(401).send({ error: "Unauthorized" });
    return undefined;
  }
  return actor;
}
