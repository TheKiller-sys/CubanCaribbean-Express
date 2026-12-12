"use client";

import { cn } from "@/lib/utils";

/**
 * Botón de envío que exige confirmación explícita antes de disparar la acción.
 * Se usa para operaciones destructivas (eliminar producto, categoría, marca).
 */
export function ConfirmSubmit({
  children,
  message,
  className,
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={cn(
        "rounded-md border border-red-200 px-2.5 py-1 text-[0.6875rem] font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50",
        className,
      )}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
