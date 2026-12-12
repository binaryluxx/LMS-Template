import { buildApp } from "../src/app";
import env from "../src/env";

const PORT = env.PORT + 11;

async function main(): Promise<void> {
  const app = buildApp();
  await app.listen({ port: PORT, host: "127.0.0.1" });

  const results: string[] = [];

  // 1. Health check (tanpa DB)
  const health = await fetch(`http://127.0.0.1:${PORT}/api/health`);
  results.push(`GET /api/health -> ${health.status} ${await health.text()}`);

  // 2. Endpoint auth tanpa cookie harus 401
  const me = await fetch(`http://127.0.0.1:${PORT}/api/auth/me`);
  results.push(`GET /api/auth/me -> ${me.status} (diharapkan 401)`);

  // 3. Rute admin tanpa cookie harus 401 (guard aktif)
  const admin = await fetch(`http://127.0.0.1:${PORT}/api/admin/news`);
  results.push(`GET /api/admin/news -> ${admin.status} (diharapkan 401)`);

  // 4. Rute publik yang tak dikenal -> 404
  const unknown = await fetch(`http://127.0.0.1:${PORT}/api/tidak-ada`);
  results.push(`GET /api/tidak-ada -> ${unknown.status} (diharapkan 404)`);

  for (const line of results) {
    // eslint-disable-next-line no-console
    console.log("[smoke]", line);
  }

  await app.close();
  process.exit(0);
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("[smoke] GAGAL:", error);
  process.exit(1);
});