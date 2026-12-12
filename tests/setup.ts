import { beforeAll } from "vitest";

/**
 * Los tests unitarios no necesitan base de datos.
 * Los de integración usan una base AISLADA (ccx_test) para no tocar datos de
 * desarrollo. Se aplica antes de cargar ningún módulo que importe Prisma.
 */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://ccx:ccx_dev_pass@localhost:55432/ccx_test?schema=public";

process.env.DATABASE_URL = TEST_DATABASE_URL;

beforeAll(() => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL no configurada para los tests");
  }
});
