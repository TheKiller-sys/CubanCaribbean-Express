// Aplica el schema Prisma a la base de datos de test aislada (ccx_test).
// Se ejecuta con: node scripts/setup-test-db.mjs
import { execFileSync } from "node:child_process";

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://ccx:ccx_dev_pass@localhost:55432/ccx_test?schema=public";

console.log(`[test-db] aplicando schema en ${TEST_DATABASE_URL.replace(/:[^:@]+@/, ":***@")}`);

execFileSync("npx", ["prisma", "db", "push", "--skip-generate"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
});

console.log("[test-db] listo");
