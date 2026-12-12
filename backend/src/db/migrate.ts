import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { migrate as migratePostgres } from "drizzle-orm/node-postgres/migrator";
import { closeDb, db, dbReady, driver, getPgliteInstance } from "./client";

async function main(): Promise<void> {
   
  console.log(`Menjalankan migrasi database (mode: ${driver})...`);
  await dbReady;

  if (driver === "postgres") {
    await migratePostgres(db, { migrationsFolder: "./drizzle" });
  } else {
    const files = (await readdir("./drizzle"))
      .filter((file) => file.endsWith(".sql"))
      .sort();
    if (files.length === 0) {
       
      console.warn("Tidak ada file migrasi di ./drizzle. Jalankan npm run db:generate.");
    }
    for (const file of files) {
      const sqlText = await readFile(join("./drizzle", file), "utf8");
      try {
        await getPgliteInstance().exec(sqlText);
         
        console.log(`  [ok] ${file}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes("already exists")) {
           
          console.log(`  [skip] ${file} (sudah diterapkan)`);
        } else {
          throw error;
        }
      }
    }
  }

   
  console.log("Migrasi selesai.");
  await closeDb();
}

main().catch((error) => {
   
  console.error("Migrasi gagal:", error);
  process.exit(1);
});