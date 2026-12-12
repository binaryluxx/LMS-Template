import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import env from "../env";
import * as schema from "./schema";

export type Database = ReturnType<typeof drizzlePg<typeof schema>>;

/**
 * Mode database:
 * - "postgres": PostgreSQL asli via DATABASE_URL (produksi / Docker).
 * - "pglite"  : Postgres embedded (WASM) untuk pengembangan tanpa instalasi.
 */
export const driver: "postgres" | "pglite" = env.DATABASE_URL ? "postgres" : "pglite";

let pool: Pool | null = null;
let pglite: PGlite | null = null;

export const db: Database = (() => {
  if (driver === "postgres") {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 15,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });
    return drizzlePg(pool, { schema });
  }
  pglite = new PGlite({ dataDir: env.PGLITE_DIR || "./.pglite" });
  return drizzlePglite(pglite, { schema }) as unknown as Database;
})();

/** Instance PGlite mentah (dipakai migrasi dev); null pada mode Postgres. */
export function getPgliteInstance(): PGlite {
  if (!pglite) throw new Error("PGlite tidak aktif pada mode ini");
  return pglite;
}

/** Resolves ketika driver DB siap dipakai (penting untuk PGlite WASM). */
export const dbReady: Promise<void> = pglite ? pglite.waitReady : Promise.resolve();

export { schema };

export async function closeDb(): Promise<void> {
  if (pool) await pool.end();
  if (pglite) await pglite.close();
}