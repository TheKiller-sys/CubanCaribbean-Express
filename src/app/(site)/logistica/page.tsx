export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { SectionHeading } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IMPORT_STAGES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Logística e importación",
  description:
    "Proceso de importación y distribución: abastecimiento, documentación, transporte internacional, coordinación aduanera y recepción controlada.",
  alternates: { canonical: "/logistica" },
};

export default function LogisticsPage() {
  return (
    <>
      <PageHero
        eyebrow="Operación"
        title="Logística e importación"
        description="Cada etapa del proceso tiene un responsable, un documento asociado y un punto de control verificable. No prometemos rutas ni plazos que no estén confirmados por escrito."
        breadcrumbs={[{ label: "Logística" }]}
      />

      <section className="bg-white py-16 lg:py-20">
        <div className="container">
          <div className="grid gap-6 lg:grid-cols-2">
            {IMPORT_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="group relative overflow-hidden rounded-xl border border-silver-200 p-7 transition-colors hover:border-silver-300"
              >
                <span className="absolute right-5 top-4 font-display text-5xl font-semibold text-silver-100 transition-colors group-hover:text-silver-200">
                  {stage.step}
                </span>
                <p className="relative text-[1rem] font-semibold text-navy-900">{stage.title}</p>
                <p className="relative mt-2 max-w-md text-[0.875rem] leading-relaxed text-silver-600">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-silver-200 bg-silver-50/60 py-16">
        <div className="container grid gap-12 lg:grid-cols-3">
          <div>
            <SectionHeading eyebrow="Documentación" title="Qué se emite" />
            <ul className="mt-6 space-y-2.5 text-[0.875rem] text-silver-700">
              {[
                "Factura comercial",
                "Packing list",
                "Bill of lading / guía aérea",
                "Certificados de origen cuando aplica",
                "Documentación sanitaria para alimentos",
                "Seguro de carga (según operación)",
              ].map((doc) => (
                <li key={doc} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-electric-500" />
                  {doc}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <SectionHeading eyebrow="Aduana" title="Alcance real" />
            <p className="mt-6 text-[0.875rem] leading-relaxed text-silver-700">
              La gestión aduanera se coordina a través de operadores autorizados. No somos autoridad
              aduanera ni emitimos autorizaciones. Los trámites, aranceles y tiempos dependen de la
              normativa vigente y de terceros habilitados.
            </p>
            <div className="mt-5">
              <Badge tone="warning">Dependencia de terceros autorizados</Badge>
            </div>
          </div>

          <div>
            <SectionHeading eyebrow="Seguimiento" title="Visibilidad de la carga" />
            <p className="mt-6 text-[0.875rem] leading-relaxed text-silver-700">
              El estado del embarque se registra manualmente a partir de información del transportista.
              No presentamos datos manuales como rastreo satelital en vivo.
            </p>
            <div className="mt-5">
              <Badge tone="info">Actualización operativa manual</Badge>
            </div>
          </div>
        </div>
      </section>

      <section className="surface-dark py-16">
        <div className="container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-display-sm font-semibold text-white">
              ¿Necesitas evaluar una operación concreta?
            </h2>
            <p className="mt-2 max-w-xl text-[0.9375rem] text-silver-300">
              Envíanos cantidades y destino. Preparamos un análisis de factibilidad antes de cotizar.
            </p>
          </div>
          <div className="flex gap-3">
            <ButtonLink href="/cotizacion" variant="gold" size="lg">
              Cotizar
            </ButtonLink>
            <ButtonLink href="/contacto" variant="outlineInvert" size="lg">
              Contacto
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
