import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const tsx = join(root, "node_modules", "tsx", "dist", "cli.mjs");
const server = join(root, "src", "server.ts");

const child = spawn(process.execPath, [tsx, server], {
  cwd: root,
  detached: true,
  stdio: "ignore",
});
child.unref();

console.log("backend launched, pid:", child.pid);
