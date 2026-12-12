import { db, schema } from "../src/lib/db/index.ts";

async function main() {
  const existing = await db.select().from(schema.users).limit(1);
  if (existing.length > 0) {
    console.log("[seed-if-empty] ya hay usuarios, no se siembra.");
    return;
  }
  console.log("[seed-if-empty] base vacía, ejecutando seed…");
  const { execSync } = await import("node:child_process");
  execSync("npm run db:seed", { stdio: "inherit" });
}

main().catch((e) => { console.error(e); process.exit(1); });
