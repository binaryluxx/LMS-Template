import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  // Kosongkan untuk mode dev PGlite (Postgres embedded, tanpa instalasi).
  // Isi URL PostgreSQL asli untuk produksi (lihat docker-compose.yml).
  DATABASE_URL: z.string().default(""),
  // Lokasi data PGlite (kosong = ./.pglite di working directory).
  PGLITE_DIR: z.string().default(""),
  // Lokasi foto absensi (kosong = ./uploads di working directory).
  UPLOADS_DIR: z.string().default(""),
  REDIS_URL: z.string().url().optional().or(z.literal("")),
  JWT_SECRET: z
    .string()
    .min(16)
    .default("dev-secret-change-me-0123456789abcdef"),
  JWT_TTL_SECONDS: z.coerce.number().int().positive().default(604_800),
  COOKIE_NAME: z.string().default("access_token"),
  TEACHER_COOKIE_NAME: z.string().default("teacher_token"),
  STUDENT_COOKIE_NAME: z.string().default("student_token"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  REVALIDATE_URL: z.string().url().optional().or(z.literal("")),
  REVALIDATE_TOKEN: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
   
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

export default env;