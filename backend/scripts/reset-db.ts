import { rm } from "node:fs/promises";
import path from "node:path";

const target = path.resolve(process.cwd(), ".pglite");

await rm(target, { recursive: true, force: true });
console.log(`[reset] Database lokal dihapus: ${target}`);
console.log("[reset] Lanjutkan dengan: npm run db:migrate && npm run db:seed");
