import { execSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
const DB_PATH = process.env.SQLITE_PATH ?? "./data/ccx.db";
mkdirSync(dirname(DB_PATH), { recursive: true });
console.log(`[db:init] generando SQL…`);
execSync("npx drizzle-kit generate", { stdio: "inherit" });
console.log(`[db:init] aplicando a ${DB_PATH}…`);
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
const dir = "./drizzle";
for (const file of readdirSync(dir).filter(f=>f.endsWith(".sql")).sort()) {
  console.log(`  · ${file}`);
  db.exec(readFileSync(`${dir}/${file}`,"utf8"));
}
db.close();
console.log(`[db:init] listo.`);
