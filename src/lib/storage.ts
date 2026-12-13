import "server-only";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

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

export async function storeProductImage(productId: string, file: File): Promise<StoredImage> {
  if (!file || file.size === 0) {
    throw new StorageError("EMPTY", "El archivo está vacío.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new StorageError("TOO_LARGE", "La imagen supera el límite de 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  
  // Validación básica de MIME
  const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/avif"];
  if (!allowedMimes.includes(file.type)) {
    throw new StorageError("UNSUPPORTED", "Formato no admitido. Usa JPG, PNG, WebP o AVIF.");
  }

  // Convertir a Base64 Data URI
  const base64 = buffer.toString("base64");
  const url = `data:${file.type};base64,${base64}`;

  return {
    url,
    mime: file.type,
    bytes: buffer.byteLength,
  };
}

export async function removeStoredImage(url: string): Promise<void> {
  // No hay archivo físico que borrar. Solo se borra de la base de datos.
  return;
}
