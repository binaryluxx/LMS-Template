import type { FastifyRequest } from "fastify";

/**
 * Login dibatasi per username, bukan per IP: ratusan siswa/guru di sekolah
 * keluar lewat satu IP NAT, jadi batas per-IP akan memblokir mereka.
 */
export const LOGIN_RATE_LIMIT = {
  max: 30,
  timeWindow: 5 * 60 * 1000,
  errorResponseBuilder: () => ({
    statusCode: 429,
    error: "Terlalu banyak percobaan login. Tunggu 5 menit lalu coba lagi.",
  }),
  keyGenerator: (request: FastifyRequest) => {
    const body = request.body as { username?: unknown } | null | undefined;
    const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
    return username || request.ip;
  },
};
