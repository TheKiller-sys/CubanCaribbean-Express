export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/site/page-shell";
import { ProductCard } from "@/components/site/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { getBrandBySlug } from "@/lib/services/catalog";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return { title: "Marca no encontrada" };
  return {
    title: brand.name,
    description:
      brand.description ??
      `Catálogo de productos ${brand.name} disponibles para cotización con importación a Cuba.`,
    alternates: { canonical: `/marcas/${brand.slug}` },
  };
}

export default async function BrandPage({ params }: { params: Params }) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  return (
    <>
      <PageHero
        eyebrow="Marca"
        title={brand.name}
        description={brand.description ?? undefined}
        breadcrumbs={[{ href: "/catalogo", label: "Catálogo" }, { label: brand.name }]}
      >
        {brand.country && (
          <p className="text-[0.8125rem] text-silver-600">
            País de origen: <span className="font-medium text-navy-900">{brand.country}</span>
          </p>
        )}
      </PageHero>

      <section className="bg-white py-12 lg:py-16">
        <div className="container">
          {brand.products.length === 0 ? (
            <EmptyState
              title="Sin productos activos de esta marca"
              description="La marca está registrada pero no tiene referencias publicadas en este momento."
              action={<ButtonLink href="/catalogo">Ver catálogo</ButtonLink>}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {brand.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
