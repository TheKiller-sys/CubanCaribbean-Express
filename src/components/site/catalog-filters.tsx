"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AVAILABILITY_LABEL } from "@/lib/constants";
import type { Availability } from "@/lib/db/schema";

export type FilterOption = { value: string; label: string; count?: number };

export function CatalogFilters({
  categories,
  brands,
  basePath,
  total,
}: {
  categories: FilterOption[];
  brands: FilterOption[];
  basePath: string;
  total: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const update = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (!value) next.delete(key);
      else next.set(key, value);
      next.delete("page");
      const qs = next.toString();
      startTransition(() => router.push(`${basePath}${qs ? `?${qs}` : ""}`));
    },
    [params, basePath, router],
  );

  const activeCount = ["category", "brand", "availability", "q", "sort"].filter((k) => params.get(k)).length;

  return (
    <div className={cn("space-y-6", pending && "opacity-60 transition-opacity")}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          update("q", String(data.get("q") ?? "").trim() || null);
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-400" />
        <input
          name="q"
          defaultValue={params.get("q") ?? ""}
          placeholder="Buscar producto, marca o SKU…"
          aria-label="Buscar en el catálogo"
          className="h-11 w-full rounded-lg border border-silver-300 bg-white pl-9 pr-3 text-sm placeholder:text-silver-500 focus:border-electric-500 focus:outline-none focus:ring-4 focus:ring-electric-500/12"
        />
      </form>

      <div className="flex items-center justify-between text-[0.75rem] text-silver-600">
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {total} resultado{total === 1 ? "" : "s"}
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => startTransition(() => router.push(basePath))}
            className="inline-flex items-center gap-1 font-medium text-electric-700 hover:text-electric-800"
          >
            <X className="h-3 w-3" /> Limpiar
          </button>
        )}
      </div>

      <FilterGroup
        title="Categoría"
        options={categories}
        selected={params.get("category")}
        onSelect={(value) => update("category", value)}
      />
      <FilterGroup
        title="Marca"
        options={brands}
        selected={params.get("brand")}
        onSelect={(value) => update("brand", value)}
      />

      <div>
        <p className="mb-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-silver-600">
          Disponibilidad
        </p>
        <div className="space-y-1.5">
          {(Object.keys(AVAILABILITY_LABEL) as Availability[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => update("availability", params.get("availability") === key ? null : key)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[0.8125rem] transition-colors",
                params.get("availability") === key
                  ? "bg-navy-900 text-white"
                  : "text-silver-700 hover:bg-silver-100",
              )}
            >
              {AVAILABILITY_LABEL[key]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-silver-600">
          Ordenar
        </p>
        <select
          value={params.get("sort") ?? "relevance"}
          onChange={(event) => update("sort", event.target.value)}
          className="h-10 w-full cursor-pointer rounded-md border border-silver-300 bg-white px-2.5 text-[0.8125rem]"
        >
          <option value="relevance">Relevancia</option>
          <option value="newest">Más recientes</option>
          <option value="name-asc">Nombre A-Z</option>
          <option value="name-desc">Nombre Z-A</option>
          <option value="price-asc">Precio ascendente</option>
          <option value="price-desc">Precio descendente</option>
        </select>
      </div>
    </div>
  );
}

function FilterGroup({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string;
  options: FilterOption[];
  selected: string | null;
  onSelect: (value: string | null) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div>
      <p className="mb-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-silver-600">
        {title}
      </p>
      <div className="max-h-64 space-y-0.5 overflow-y-auto pr-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onSelect(selected === option.value ? null : option.value)}
            className={cn(
              "flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[0.8125rem] transition-colors",
              selected === option.value
                ? "bg-navy-900 text-white"
                : "text-silver-700 hover:bg-silver-100",
            )}
          >
            <span className="truncate">{option.label}</span>
            {option.count !== undefined && (
              <span
                className={cn(
                  "ml-2 shrink-0 text-[0.6875rem]",
                  selected === option.value ? "text-silver-300" : "text-silver-500",
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
