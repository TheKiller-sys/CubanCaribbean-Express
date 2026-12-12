import { hash, verify } from "@node-rs/argon2";

/**
 * Hashing con Argon2id (parámetros recomendados OWASP 2024 para auth interactiva).
 * memoryCost 19 MiB, timeCost 2, parallelism 1.
 */
const OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  algorithm: 2 as const, // Argon2id
};

export async function hashPassword(plain: string): Promise<string> {
  if (plain.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
  return hash(plain, OPTIONS);
}

export async function verifyPassword(digest: string, plain: string): Promise<boolean> {
  try {
    return await verify(digest, plain, OPTIONS);
  } catch {
    return false;
  }
}

export function passwordStrength(plain: string): { score: number; issues: string[] } {
  const issues: string[] = [];
  if (plain.length < 10) issues.push("mínimo 10 caracteres");
  if (!/[A-Z]/.test(plain)) issues.push("una mayúscula");
  if (!/[a-z]/.test(plain)) issues.push("una minúscula");
  if (!/[0-9]/.test(plain)) issues.push("un número");
  if (!/[^A-Za-z0-9]/.test(plain)) issues.push("un símbolo");
  const score = Math.max(0, 5 - issues.length);
  return { score, issues };
}
