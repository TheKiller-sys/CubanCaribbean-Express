"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

export type ProductImageItem = {
  id: string;
  url: string;
  alt: string | null;
  isPrimary: boolean;
};

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export function ProductImages({
  productId,
  images,
}: {
  productId: string;
  images: ProductImageItem[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(file: File) {
    setError(null);
    setNotice(null);

    if (!ACCEPTED.includes(file.type)) {
      setError("Formato no admitido. Usa JPG, PNG, WebP o AVIF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("La imagen supera el límite de 5 MB.");
      return;
    }

    setBusy("upload");
    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch(`/api/admin/products/${productId}/images`, {
        method: "POST",
        body,
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "No se pudo subir la imagen.");
        return;
      }

      setNotice("Imagen añadida.");
      startTransition(() => router.refresh());
    } catch {
      setError("Error de red al subir la imagen.");
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove(imageId: string) {
    setError(null);
    setNotice(null);
    setBusy(imageId);
    try {
      const response = await fetch(
        `/api/admin/products/${productId}/images?imageId=${encodeURIComponent(imageId)}`,
        { method: "DELETE" },
      );
      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "No se pudo eliminar la imagen.");
        return;
      }

      setNotice("Imagen eliminada.");
      startTransition(() => router.refresh());
    } catch {
      setError("Error de red al eliminar la imagen.");
    } finally {
      setBusy(null);
    }
  }

  async function setPrimary(imageId: string) {
    setError(null);
    setNotice(null);
    setBusy(imageId);
    try {
      const response = await fetch(`/api/admin/products/${productId}/images`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageId }),
      });
      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(payload.error ?? "No se pudo marcar como principal.");
        return;
      }

      setNotice("Imagen principal actualizada.");
      startTransition(() => router.refresh());
    } catch {
      setError("Error de red al actualizar la imagen.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-xl border border-silver-200 bg-white">
      <div className="border-b border-silver-200 px-5 py-4">
        <h2 className="text-[0.9375rem] font-semibold text-navy-900">Imágenes</h2>
        <p className="mt-0.5 text-[0.75rem] text-silver-600">
          La imagen principal es la que aparece en el catálogo y en la ficha pública. JPG, PNG, WebP o
          AVIF, máximo 5 MB.
        </p>
      </div>

      <div className="space-y-4 px-5 py-4">
        {images.length === 0 ? (
          <p className="rounded-lg border border-dashed border-silver-300 bg-silver-50 px-4 py-6 text-center text-[0.8125rem] text-silver-600">
            Este producto aún no tiene imágenes.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((image) => (
              <li
                key={image.id}
                className="group relative overflow-hidden rounded-lg border border-silver-200 bg-silver-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.url}
                  alt={image.alt ?? "Imagen del producto"}
                  className="aspect-[4/3] w-full object-cover"
                />

                {image.isPrimary && (
                  <span className="absolute left-2 top-2 rounded bg-navy-900/90 px-1.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-wide text-white">
                    Principal
                  </span>
                )}

                <div className="flex items-center justify-between gap-1 border-t border-silver-200 bg-white px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setPrimary(image.id)}
                    disabled={image.isPrimary || busy !== null}
                    className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-silver-600 transition-colors hover:text-electric-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busy === image.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Star className="h-3 w-3" />
                    )}
                    Principal
                  </button>

                  <button
                    type="button"
                    onClick={() => remove(image.id)}
                    disabled={busy !== null}
                    aria-label="Eliminar imagen"
                    className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-silver-600 transition-colors hover:text-red-600 disabled:opacity-40"
                  >
                    {busy === image.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Trash2 className="h-3 w-3" />
                    )}
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            id="product-image-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={busy !== null}
            onClick={() => inputRef.current?.click()}
          >
            {busy === "upload" ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Subiendo…
              </>
            ) : (
              <>
                <ImagePlus className="mr-1.5 h-3.5 w-3.5" /> Subir imagen
              </>
            )}
          </Button>
        </div>

        {error && (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[0.75rem] text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[0.75rem] text-emerald-700">
            {notice}
          </p>
        )}
      </div>
    </section>
  );
}
