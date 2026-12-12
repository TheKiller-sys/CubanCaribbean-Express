import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | "…")[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }

  return (
    <nav aria-label="Paginación" className="flex items-center justify-center gap-1.5">
      <PageArrow href={buildHref(page - 1)} disabled={page <= 1} label="Anterior">
        <ChevronLeft className="h-4 w-4" />
      </PageArrow>
      {pages.map((p, index) =>
        p === "…" ? (
          <span key={`gap-${index}`} className="px-1.5 text-silver-400">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={buildHref(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              "flex h-9 min-w-9 items-center justify-center rounded-md border px-2.5 text-[0.8125rem] font-medium transition-colors",
              p === page
                ? "border-navy-900 bg-navy-900 text-white"
                : "border-silver-300 bg-white text-navy-700 hover:border-navy-300 hover:bg-silver-50",
            )}
          >
            {p}
          </Link>
        ),
      )}
      <PageArrow href={buildHref(page + 1)} disabled={page >= totalPages} label="Siguiente">
        <ChevronRight className="h-4 w-4" />
      </PageArrow>
    </nav>
  );
}

function PageArrow({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const base =
    "flex h-9 w-9 items-center justify-center rounded-md border text-navy-700 transition-colors";
  if (disabled) {
    return (
      <span aria-disabled className={cn(base, "cursor-not-allowed border-silver-200 text-silver-300")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} className={cn(base, "border-silver-300 bg-white hover:bg-silver-50")}>
      {children}
    </Link>
  );
}
