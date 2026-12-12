import { buildApp } from "./app";
import { closeDb } from "./db/client";
import { ensureSiteSettings } from "./db/site-settings";
import { cache } from "./cache/redis";
import env from "./env";

const app = buildApp();

async function main(): Promise<void> {
  try {
    await ensureSiteSettings();
    await app.listen({ port: env.PORT, host: "0.0.0.0" });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  app.log.info(`Menerima ${signal}, menutup server...`);
  try {
    await app.close();
  } catch (error) {
    app.log.error(error);
  }
  await cache.quit().catch(() => undefined);
  await closeDb().catch(() => undefined);
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void main();
