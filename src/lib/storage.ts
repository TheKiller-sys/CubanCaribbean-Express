import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Adaptador de almacenamiento de imágenes.
 *
 * Implementación actual: disco local bajo `storage/uploads/`.
 * El directorio está FUERA de `public/` a propósito: Next solo sirve de `public`
 * los archivos presentes en el build, así que una imagen subida en runtime daría
 * 404. Las imágenes se sirven a través de `src/app/uploads/[...path]/route.ts`.
 *
 * LIMITACIÓN CONOCIDA: el filesystem no es persistente en despliegues serverless
 * (Vercel, Lambda) ni se comparte entre réplicas sin volumen. Para producción real
 * hay que sustituir `writeImage`/`removeImage` por un adaptador S3-compatible.
 */

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const PUBLIC_PREFIX = "/uploads/products";
const DISK_DIR = path.join(process.cwd(), "storage", "uploads", "products");

type Signature = {
  ext: string;
  mime: string;
  test: (buffer: Buffer) => boolean;
};

/** Validación por magic bytes: el MIME declarado por el cliente no es confiable. */
const SIGNATURES: Signature[] = [
  {
    ext: "jpg",
    mime: "image/jpeg",
    test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: "png",
    mime: "image/png",
    test: (b) =>
      b.length > 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    ext: "webp",
    mime: "image/webp",
    test: (b) =>
      b.length > 12 &&
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP",
  },
  {
    ext: "avif",
    mime: "image/avif",
    test: (b) => b.length > 12 && b.toString("ascii", 4, 8) === "ftyp" && b.toString("ascii", 8, 12) === "avif",
  },
];

export const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export type StorageErrorCode = "EMPTY" | "TOO_LARGE" | "UNSUPPORTED";

export class StorageError extends Error {
  code: StorageErrorCode;

  constructor(code: StorageErrorCode, message: string) {
    super(message);
    this.name = "StorageError";
    this.code = code;
  }
}

export type StoredImage = {
  url: string;
  mime: string;
  bytes: number;
};

function detect(buffer: Buffer): Signature {
  const match = SIGNATURES.find((signature) => signature.test(buffer));
  if (!match) {
    throw new StorageError(
      "UNSUPPORTED",
      "Formato no admitido. Sube JPG, PNG, WebP o AVIF.",
    );
  }
  return match;
}

/** Evita path traversal: el id solo puede ser alfanumérico, guion o guion bajo. */
function safeId(productId: string): string {
  const cleaned = productId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (cleaned.length === 0) throw new StorageError("UNSUPPORTED", "Identificador de producto inválido.");
  return cleaned;
}

export async function storeProductImage(productId: string, file: File): Promise<StoredImage> {
  if (!file || file.size === 0) {
    throw new StorageError("EMPTY", "El archivo está vacío.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new StorageError("TOO_LARGE", "La imagen supera el límite de 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const signature = detect(buffer);

  await mkdir(DISK_DIR, { recursive: true });

  const filename = `${safeId(productId)}-${randomUUID()}.${signature.ext}`;
  await writeFile(path.join(DISK_DIR, filename), buffer, { flag: "wx" });

  return {
    url: `${PUBLIC_PREFIX}/${filename}`,
    mime: signature.mime,
    bytes: buffer.byteLength,
  };
}

/**
 * Resuelve una URL de imagen almacenada a su ruta en disco.
 * Devuelve `null` si la ruta no pertenece al almacén o intenta salirse de él.
 */
export function resolveStoredImage(url: string): string | null {
  if (!url.startsWith(`${PUBLIC_PREFIX}/`)) return null;

  const filename = url.slice(PUBLIC_PREFIX.length + 1);
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp|avif)$/.test(filename)) return null;

  const resolved = path.join(DISK_DIR, filename);
  if (!resolved.startsWith(DISK_DIR)) return null;

  return resolved;
}

/**
 * Borra el archivo físico. Solo acepta rutas emitidas por `storeProductImage`;
 * cualquier otra URL se ignora para no permitir borrados arbitrarios.
 */
export async function removeStoredImage(url: string): Promise<void> {
  const resolved = resolveStoredImage(url);
  if (!resolved) return;
  await unlink(resolved).catch(() => undefined);
}
