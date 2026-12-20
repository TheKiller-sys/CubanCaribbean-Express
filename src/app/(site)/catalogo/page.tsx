export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHero } from "@/components/site/page-shell";
import { ProductCard } from "@/components/site/product-card";
import { CatalogFilters } from "@/components/site/catalog-filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { getBrands, getCategories, listProducts } from "@/lib/services/catalog";
import { buildQueryString } from "@/lib/utils";
import type { Availability } from "@/lib/db/schema";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Catálogo de electrodomésticos y alimentos con especificaciones técnicas, disponibilidad y cotización bajo pedido.",
  alternates: { canonical: "/catalogo" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? 1);
  const q = first(sp.q) ?? undefined;
  const category = first(sp.category) ?? undefined;
  const brand = first(sp.brand) ?? undefined;
  const availability = first(sp.availability) as Availability | undefined;
  const sort = (first(sp.sort) ?? "relevance") as
    | "relevance"
    | "name-asc"
    | "name-desc"
    | "price-asc"
    | "price-desc"
    | "newest";

  const [result, categories, brands] = await Promise.all([
    listProducts({ page, q, category, brand, availability, sort, perPage: 12 }),
    getCategories(),
    getBrands(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Catálogo"
        title="Productos disponibles para cotización"
        description="Filtre por categoría, marca y disponibilidad. Toda la información proviene del sistema de inventario y catálogo."
        breadcrumbs={[{ label: "Catálogo" }]}
      />

      <section className="bg-white py-12 lg:py-16">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <Suspense fallback={<div className="h-96 skeleton" />}>
                <CatalogFilters
                  basePath="/catalogo"
                  total={result.total}
                  categories={categories.map((c) => ({
                    value: c.slug,
                    label: c.name,
                    count: c._count.products,
                  }))}
                  brands={brands.map((b) => ({
                    value: b.slug,
                    label: b.name,
                    count: b._count.products,
                  }))}
                />
              </Suspense>
            </aside>

            <div>
              {result.items.length === 0 ? (
                <EmptyState
                  title="No encontramos productos con esos filtros"
                  description="Prueba con otro término de búsqueda o elimina algunos filtros."
                  action={
                    <ButtonLink href="/catalogo" variant="secondary">
                      Ver todo el catálogo
                    </ButtonLink>
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {result.items.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  <div className="mt-12">
                    <Pagination
                      page={result.page}
                      totalPages={result.totalPages}
                      buildHref={(p) =>
                        `/catalogo${buildQueryString({ q, category, brand, availability, sort, page: p })}`
                      }
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
