import { describe, expect, it } from "vitest";
import type { FastifyRequest } from "fastify";
import { LOGIN_RATE_LIMIT } from "../src/lib/rate-limit";

const key = (body: unknown, ip = "10.0.0.1"): string =>
  LOGIN_RATE_LIMIT.keyGenerator({ body, ip } as unknown as FastifyRequest);

describe("LOGIN_RATE_LIMIT", () => {
  it("membatasi per username, bukan per IP (satu IP sekolah = banyak siswa)", () => {
    expect(key({ username: "Siswa.A" })).toBe("siswa.a");
    expect(key({ username: "siswa.b" })).toBe("siswa.b");
    expect(key({ username: "SISWA.A" })).toBe("siswa.a");
  });

  it("jatuh ke IP bila body tidak berisi username", () => {
    expect(key(undefined)).toBe("10.0.0.1");
    expect(key({})).toBe("10.0.0.1");
    expect(key({ username: "   " })).toBe("10.0.0.1");
  });
});
