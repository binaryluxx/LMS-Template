// Entry untuk shared hosting yang hanya menerima .js/.mjs, bukan .ts.
// tsx mendaftarkan loader TypeScript lalu menjalankan server asli.
import { execFileSync } from "node:child_process";
import { register } from "tsx/esm/api";

// Sebagian hosting menjalankan server.mjs langsung (bukan `npm start`),
// sehingga migrate+seed di package.json terlewati. Migrasi dijalankan di sini
// agar schema DB produksi ikut ter-update setiap deploy.
execFileSync(process.execPath, ["./node_modules/tsx/dist/cli.mjs", "src/db/migrate.ts"], {
  stdio: "inherit",
});

register();
await import("./src/server.ts");
