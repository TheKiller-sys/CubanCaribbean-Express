export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageCheck, ShieldCheck, Snowflake, Zap } from "lucide-react";

import { Breadcrumbs, ProductJsonLd } from "@/components/site/page-shell";
import { ProductCard } from "@/components/site/product-card";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { getProductBySlug, getRelatedProducts } from "@/lib/services/catalog";
import { AVAILABILITY_LABEL, AVAILABILITY_TONE, DIVISION_LABEL } from "@/lib/constants";
import { formatMoney } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug.toLowerCase());
  if (!product) return { title: "Producto no encontrado" };
  return {
    title: product.name,
    description: product.shortDescription,
    alternates: { canonical: `/productos/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.shortDescription,
      images: product.images[0]?.url ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export const revalidate = 60;

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug.toLowerCase());
  if (!product) notFound();

  const related = await getRelatedProducts(product.id, product.categoryId, 3);
  const totalStock = product.inventory.reduce((sum, item) => sum + (item.onHand - item.reserved), 0);
  const primaryImage = product.images.find((i) => i.isPrimary) ?? product.images[0];

  const specs: { label: string; value: string }[] = [
    product.brand && { label: "Marca", value: product.brand.name },
    product.model && { label: "Modelo", value: product.model },
    { label: "SKU", value: product.sku },
    product.originCountry && { label: "País de origen", value: product.originCountry },
    product.voltage && { label: "Voltaje", value: product.voltage },
    product.frequency && { label: "Frecuencia", value: product.frequency },
    product.powerWatts && { label: "Potencia", value: `${product.powerWatts} W` },
    product.capacityLiters && { label: "Capacidad", value: `${product.capacityLiters} L` },
    product.dimensionsCm && { label: "Dimensiones", value: product.dimensionsCm },
    product.energyClass && { label: "Clase energética", value: product.energyClass },
    product.warrantyMonths && { label: "Garantía", value: `${product.warrantyMonths} meses` },
    product.storageConditions && { label: "Almacenamiento", value: product.storageConditions },
    product.shelfLifeDays && { label: "Vida útil", value: `${product.shelfLifeDays} días` },
    product.netWeightGrams && { label: "Peso neto", value: `${product.netWeightGrams} g` },
    product.unitsPerCase && { label: "Unidades por caja", value: String(product.unitsPerCase) },
    product.sanitaryRegistry && { label: "Registro sanitario", value: product.sanitaryRegistry },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <>
      <ProductJsonLd
        name={product.name}
        description={product.shortDescription}
        sku={product.sku}
        brand={product.brand?.name}
        priceCents={product.priceCents}
        currency={product.currency}
        availability={product.availability}
        slug={product.slug}
      />

      <div className="border-b border-silver-200 bg-silver-50/60">
        <div className="container py-4">
          <Breadcrumbs
            items={[
              { href: "/catalogo", label: "Catálogo" },
              {
                href: product.division === "APPLIANCE" ? "/electrodomesticos" : "/alimentos",
                label: DIVISION_LABEL[product.division],
              },
              { href: `/catalogo?category=${product.category.slug}`, label: product.category.name },
              { label: product.name },
            ]}
          />
        </div>
      </div>

      <section className="bg-white py-10 lg:py-14">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <div className="overflow-hidden rounded-xl border border-silver-200 bg-silver-100">
                {primaryImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={primaryImage.url}
                    alt={primaryImage.alt ?? product.name}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center">
                    <span className="font-display text-4xl text-silver-400">{product.name.slice(0, 1)}</span>
                  </div>
                )}
              </div>
              {product.images.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {product.images.slice(0, 4).map((image) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={image.id}
                      src={image.url}
                      alt={image.alt ?? product.name}
                      className="aspect-square w-full rounded-md border border-silver-200 object-cover"
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{DIVISION_LABEL[product.division]}</Badge>
                <Badge tone={AVAILABILITY_TONE[product.availability]} dot>
                  {AVAILABILITY_LABEL[product.availability]}
                </Badge>
                {product.isFeatured && <Badge tone="gold">Destacado</Badge>}
              </div>

              <h1 className="mt-4 font-display text-display-sm font-semibold text-navy-900">
                {product.name}
              </h1>
              <p className="mt-1 text-[0.8125rem] text-silver-500">
                {product.brand?.name ?? "Marca por confirmar"} · SKU {product.sku}
              </p>

              <p className="mt-5 text-[1rem] leading-relaxed text-silver-700">{product.shortDescription}</p>

              <div className="mt-7 rounded-xl border border-silver-200 bg-silver-50/70 p-5">
                <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-silver-600">
                  {product.isQuoteOnly ? "Condición comercial" : "Precio de referencia"}
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-navy-900">
                  {product.isQuoteOnly
                    ? "Bajo cotización"
                    : formatMoney(product.priceCents, product.currency)}
                </p>
                <p className="mt-1.5 text-[0.75rem] text-silver-600">
                  {product.isQuoteOnly
                    ? "Sujeto a disponibilidad internacional y flete al destino."
                    : "Precio referencial. Se confirma al momento de la orden."}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-silver-200 pt-4 text-[0.8125rem]">
                  <div>
                    <dt className="text-silver-500">Unidades libres</dt>
                    <dd className="font-semibold text-navy-900">{totalStock}</dd>
                  </div>
                  <div>
                    <dt className="text-silver-500">Almacenes</dt>
                    <dd className="font-semibold text-navy-900">{product.inventory.length}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-col gap-2">
                  <ButtonLink
                    href={`/cotizacion?producto=${product.slug}`}
                    variant="primary"
                    size="lg"
                    className="w-full"
                  >
                    Añadir a la solicitud de cotización
                  </ButtonLink>
                  <ButtonLink href="/contacto" variant="secondary" size="md" className="w-full">
                    Consultar con un asesor
                  </ButtonLink>
                </div>
              </div>

              <ul className="mt-6 space-y-3">
                {product.division === "APPLIANCE" ? (
                  <>
                    <Feature icon={<Zap className="h-4 w-4" />} text="Compatibilidad eléctrica documentada por modelo." />
                    <Feature icon={<ShieldCheck className="h-4 w-4" />} text="Garantía sujeta a condiciones del fabricante." />
                    <Feature icon={<PackageCheck className="h-4 w-4" />} text="Embalaje de exportación verificado antes del despacho." />
                  </>
                ) : (
                  <>
                    <Feature icon={<Snowflake className="h-4 w-4" />} text="Cadena de frío gestionada cuando el producto lo requiere." />
                    <Feature icon={<PackageCheck className="h-4 w-4" />} text="Trazabilidad por lote y control FEFO en el despacho." />
                    <Feature icon={<ShieldCheck className="h-4 w-4" />} text="Documentación sanitaria registrada cuando está disponible." />
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-silver-200 bg-white py-12 lg:py-16">
        <div className="container grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
          <div>
            <h2 className="font-display text-xl font-semibold text-navy-900">Descripción</h2>
            <div className="prose-editorial mt-4">
              {product.description.split("\n").filter(Boolean).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            {product.ingredients && (
              <>
                <h3 className="mt-8 font-display text-lg font-semibold text-navy-900">Ingredientes</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-silver-700">
                  {product.ingredients}
                </p>
              </>
            )}
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-navy-900">Ficha técnica</h2>
            <dl className="mt-4 divide-y divide-silver-100 border-y border-silver-100">
              {specs.map((spec) => (
                <div key={spec.label} className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-[0.8125rem] text-silver-600">{spec.label}</dt>
                  <dd className="text-right text-[0.8125rem] font-medium text-navy-900">{spec.value}</dd>
                </div>
              ))}
            </dl>
            {!product.voltage && product.division === "APPLIANCE" && (
              <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-[0.75rem] leading-relaxed text-amber-800">
                Voltaje y frecuencia pendientes de confirmación del fabricante. Se validan antes de
                emitir la cotización definitiva.
              </p>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-silver-50/60 py-14">
          <div className="container">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-navy-900">
                Productos relacionados
              </h2>
              <Link
                href={`/catalogo?category=${product.category.slug}`}
                className="text-[0.8125rem] font-medium text-electric-700 hover:text-electric-800"
              >
                Ver categoría
              </Link>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function Feature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-start gap-2.5 text-[0.8125rem] text-silver-700">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy-700">
        {icon}
      </span>
      {text}
    </li>
  );
}
