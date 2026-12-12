import jwt from "jsonwebtoken";
import env from "../env";

export interface TokenPayload {
  adminId: string;
  role: string;
}

export function signAccessToken(payload: TokenPayload): string {
  return jwt.sign(
    { adminId: payload.adminId, role: payload.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_TTL_SECONDS },
  );
}

export function verifyAccessToken(token: string): TokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET) as {
    adminId?: string;
    role?: string;
  };
  if (!decoded.adminId || !decoded.role) {
    throw new Error("Invalid token payload");
  }
  return { adminId: decoded.adminId, role: decoded.role };
}

export interface TeacherTokenPayload {
  teacherId: string;
}

export function signTeacherToken(payload: TeacherTokenPayload): string {
  return jwt.sign({ teacherId: payload.teacherId }, env.JWT_SECRET, {
    expiresIn: env.JWT_TTL_SECONDS,
  });
}

export function verifyTeacherToken(token: string): TeacherTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET) as { teacherId?: string };
  if (!decoded.teacherId) {
    throw new Error("Invalid teacher token payload");
  }
  return { teacherId: decoded.teacherId };
}

export interface StudentTokenPayload {
  userId: string;
}

export function signStudentToken(payload: StudentTokenPayload): string {
  return jwt.sign({ userId: payload.userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_TTL_SECONDS,
  });
}

export function verifyStudentToken(token: string): StudentTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET) as { userId?: string };
  if (!decoded.userId) {
    throw new Error("Invalid student token payload");
  }
  return { userId: decoded.userId };
}