import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { QuotationForm } from "@/components/site/quotation-form";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Solicitar cotización",
  description:
    "Solicita una cotización comercial de varios productos con destino en Cuba. Sin registro obligatorio y con revisión de disponibilidad.",
  alternates: { canonical: "/cotizacion" },
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ producto?: string }>;

export default async function QuotationPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;

  const products = await prisma.product.findMany({
    where: { isActive: true },
    select: {
      id: true,
      slug: true,
      name: true,
      sku: true,
      isQuoteOnly: true,
      priceCents: true,
      category: { select: { name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    take: 200,
  });

  const preset = sp.producto
    ? await prisma.product.findFirst({
        where: { slug: sp.producto, isActive: true },
        select: { id: true },
      })
    : null;

  return (
    <>
      <PageHero
        eyebrow="Cotización"
        title="Solicitar cotización comercial"
        description="Añade todos los productos que necesites en una sola solicitud. Revisamos disponibilidad, condiciones y factibilidad logística antes de emitir la cotización formal."
        breadcrumbs={[{ label: "Cotización" }]}
      />

      <section className="bg-silver-50/60 py-12 lg:py-16">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[1.55fr_1fr] lg:gap-14">
            <QuotationForm
              presetProductId={preset?.id}
              products={products.map((p) => ({
                id: p.id,
                slug: p.slug,
                name: p.name,
                sku: p.sku,
                isQuoteOnly: p.isQuoteOnly,
                priceCents: p.priceCents,
                category: p.category.name,
              }))}
            />

            <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-xl border border-silver-200 bg-white p-6">
                <h2 className="text-[0.9375rem] font-semibold text-navy-900">Qué ocurre después</h2>
                <ol className="mt-4 space-y-4">
                  {[
                    "Registro de la solicitud con referencia única.",
                    "Revisión de disponibilidad y condiciones del proveedor.",
                    "Preparación de la cotización formal en PDF.",
                    "Envío por correo con validez y términos comerciales.",
                    "Negociación y confirmación de la orden.",
                  ].map((step, index) => (
                    <li key={step} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[0.6875rem] font-semibold text-white">
                        {index + 1}
                      </span>
                      <span className="text-[0.8125rem] leading-relaxed text-silver-700">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-6">
                <h2 className="text-[0.875rem] font-semibold text-amber-900">Antes de enviar</h2>
                <ul className="mt-3 space-y-2 text-[0.8125rem] leading-relaxed text-amber-800">
                  <li>· Verifica voltaje y frecuencia si es electrodoméstico.</li>
                  <li>· Confirma condiciones de almacenamiento si es alimento.</li>
                  <li>· Indica cantidades reales para dimensionar el flete.</li>
                </ul>
              </div>

              <div className="rounded-xl border border-silver-200 bg-white p-6">
                <h2 className="text-[0.9375rem] font-semibold text-navy-900">Pago en línea</h2>
                <p className="mt-2 text-[0.8125rem] leading-relaxed text-silver-600">
                  Desactivado. Las condiciones de pago se acuerdan formalmente en la cotización, una vez
                  validadas las condiciones comerciales y bancarias.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
