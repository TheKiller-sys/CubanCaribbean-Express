import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { PageHero } from "@/components/site/page-shell";
import { QuotationForm } from "@/components/site/quotation-form";
import { db, schema } from "@/lib/db";

export const metadata: Metadata = {
  title: "Solicitar cotización",
  description: "Solicita una cotización comercial de varios productos con destino en Cuba.",
  alternates: { canonical: "/cotizacion" },
};

export const dynamic = "force-dynamic";

type SP = Promise<{ producto?: string }>;

export default async function QuotationPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const rows = await db.select({
    id: schema.products.id, slug: schema.products.slug, name: schema.products.name,
    sku: schema.products.sku, isQuoteOnly: schema.products.isQuoteOnly,
    priceCents: schema.products.priceCents, categoryName: schema.categories.name,
  }).from(schema.products)
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .where(eq(schema.products.isActive, true))
    .orderBy(desc(schema.products.isFeatured), asc(schema.products.name))
    .limit(200);

  const products = rows.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, sku: p.sku,
    isQuoteOnly: p.isQuoteOnly, priceCents: p.priceCents, category: p.categoryName,
  }));

  const preset = sp.producto
    ? (await db.select({ id: schema.products.id }).from(schema.products)
        .where(eq(schema.products.slug, sp.producto)).limit(1))[0]
    : null;

  return (
    <>
      <PageHero eyebrow="Cotización" title="Solicitar cotización comercial"
        description="Añade todos los productos que necesites en una sola solicitud."
        breadcrumbs={[{ label: "Cotización" }]} />
      <section className="bg-silver-50/60 py-12 lg:py-16">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[1.55fr_1fr] lg:gap-14">
            <QuotationForm presetProductId={preset?.id} products={products} />
            <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-xl border border-silver-200 bg-white p-6">
                <h2 className="text-[0.9375rem] font-semibold text-navy-900">Qué ocurre después</h2>
                <ol className="mt-4 space-y-4">
                  {["Registro de la solicitud con referencia única.","Revisión de disponibilidad.","Cotización formal en PDF.","Envío por correo con validez.","Negociación y confirmación."].map((step, i) => (
                    <li key={step} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[0.6875rem] font-semibold text-white">{i + 1}</span>
                      <span className="text-[0.8125rem] leading-relaxed text-silver-700">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-6">
                <h2 className="text-[0.875rem] font-semibold text-amber-900">Antes de enviar</h2>
                <ul className="mt-3 space-y-2 text-[0.8125rem] leading-relaxed text-amber-800">
                  <li>· Verifica voltaje y frecuencia.</li>
                  <li>· Confirma almacenamiento si es alimento.</li>
                  <li>· Indica cantidades reales.</li>
                </ul>
              </div>
              <div className="rounded-xl border border-silver-200 bg-white p-6">
                <h2 className="text-[0.9375rem] font-semibold text-navy-900">Pago en línea</h2>
                <p className="mt-2 text-[0.8125rem] leading-relaxed text-silver-600">Desactivado. Las condiciones se acuerdan en la cotización.</p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
