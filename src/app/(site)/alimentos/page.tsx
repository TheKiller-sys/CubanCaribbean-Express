export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHero } from "@/components/site/page-shell";
import { ProductCard } from "@/components/site/product-card";
import { CatalogFilters } from "@/components/site/catalog-filters";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { getBrands, getCategories, listProducts } from "@/lib/services/catalog";
import { buildQueryString } from "@/lib/utils";
import type { Availability } from "@/lib/db/schema";

export const metadata: Metadata = {
  title: "Alimentos",
  description:
    "Arroz, granos, aceites, conservas, lácteos y congelados con control de lote, vida útil y condiciones de almacenamiento.",
  alternates: { canonical: "/alimentos" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function FoodPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? 1);
  const category = first(sp.category) ?? undefined;
  const brand = first(sp.brand) ?? undefined;
  const availability = first(sp.availability) as Availability | undefined;

  const [result, categories, brands] = await Promise.all([
    listProducts({ page, category, brand, availability, perPage: 12 }),
    getCategories("FOOD"),
    getBrands(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="División"
        title="Alimentos"
        description="Productos de consumo masivo y foodservice con trazabilidad por lote. Los perecederos se gestionan bajo FEFO (primero en vencer, primero en salir)."
        breadcrumbs={[{ label: "Alimentos" }]}
      >
        <div className="flex flex-wrap gap-2">
          {categories.slice(0, 8).map((c) => (
            <a
              key={c.id}
              href={`/alimentos?category=${c.slug}`}
              className="rounded-full border border-silver-300 bg-white px-3 py-1.5 text-[0.75rem] font-medium text-navy-700 transition-colors hover:border-navy-900 hover:text-navy-900"
            >
              {c.name}
            </a>
          ))}
        </div>
      </PageHero>

      <section className="bg-white py-12 lg:py-16">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <Suspense fallback={<div className="h-96 skeleton" />}>
                <CatalogFilters
                  basePath="/alimentos"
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
                  title="Sin alimentos con esos filtros"
                  description="Ajusta la búsqueda o consulta el catálogo completo."
                  action={<ButtonLink href="/catalogo">Ver catálogo</ButtonLink>}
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
                        `/alimentos${buildQueryString({ category, brand, availability, page: p })}`
                      }
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-silver-200 bg-silver-50/60 py-16">
        <div className="container">
          <SectionHeading
            eyebrow="Cadena de frío"
            title="Control de perecederos"
            description="Los productos congelados y refrigerados se gestionan como categorías de inventario diferenciadas, con lote y fecha de vencimiento."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Lote y vencimiento",
                body: "Cada recepción registra lote y fecha de expiración. El despacho sigue FEFO para minimizar mermas.",
              },
              {
                title: "Condiciones de almacenamiento",
                body: "La ficha indica temperatura y humedad requeridas. Un producto que no cumple no se despacha.",
              },
              {
                title: "Documentación sanitaria",
                body: "Se registra el número de registro sanitario cuando está disponible, sin declararlo cuando no existe.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-silver-200 bg-white p-6">
                <p className="font-display text-lg font-semibold text-navy-900">{item.title}</p>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-silver-600">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
