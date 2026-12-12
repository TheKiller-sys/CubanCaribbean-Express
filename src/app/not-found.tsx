import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-white px-4">
      <div className="text-center">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.2em] text-electric-600">Error 404</p>
        <h1 className="mt-3 font-display text-display-md font-semibold text-navy-900">
          Página no encontrada
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] text-silver-600">
          El recurso solicitado no existe o fue movido. Puedes volver al inicio o revisar el catálogo.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <ButtonLink href="/">Volver al inicio</ButtonLink>
          <ButtonLink href="/catalogo" variant="secondary">
            Ver catálogo
          </ButtonLink>
        </div>
        <p className="mt-6 text-[0.75rem] text-silver-500">
          ¿Buscabas el panel administrativo?{" "}
          <Link href="/admin" className="font-medium text-electric-700 underline">
            Ir al acceso
          </Link>
        </p>
      </div>
    </div>
  );
}
