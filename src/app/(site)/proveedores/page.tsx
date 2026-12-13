export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { SectionHeading } from "@/components/ui/section";
import { SupplierForm } from "@/components/site/supplier-form";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Proveedores",
  description:
    "Portal de proveedores: envía tu propuesta de suministro de electrodomésticos o alimentos para el mercado cubano.",
  alternates: { canonical: "/proveedores" },
};

export default function SuppliersPage() {
  return (
    <>
      <PageHero
        eyebrow="Proveedores"
        title="Trabaja con nosotros"
        description="Evaluamos fabricantes y distribuidores internacionales de electrodomésticos y alimentos. La evaluación documental no implica contratación."
        breadcrumbs={[{ label: "Proveedores" }]}
      />

      <section className="bg-white py-16 lg:py-20">
        <div className="container grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div>
            <SectionHeading eyebrow="Proceso" title="Qué evaluamos" />
            <ol className="mt-8 space-y-5">
              {[
                {
                  title: "Documentación legal",
                  body: "Registro mercantil, licencias de exportación y representación comercial verificable.",
                },
                {
                  title: "Capacidad de suministro",
                  body: "Volumen mensual, tiempos de producción y consistencia entre lotes.",
                },
                {
                  title: "Cumplimiento técnico",
                  body: "Especificaciones eléctricas documentadas o documentación sanitaria para alimentos.",
                },
                {
                  title: "Condiciones comerciales",
                  body: "Incoterm, condiciones de pago, empaque de exportación y garantía.",
                },
              ].map((item, index) => (
                <li key={item.title} className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[0.75rem] font-semibold text-white">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[0.9375rem] font-medium text-navy-900">{item.title}</p>
                    <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-silver-600">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-8 rounded-xl border border-silver-200 bg-silver-50/60 p-5">
              <p className="text-[0.8125rem] font-semibold text-navy-900">Categorías de interés</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  "Línea blanca",
                  "Climatización",
                  "Cocción",
                  "Pequeños electrodomésticos",
                  "Arroz y cereales",
                  "Aceites",
                  "Conservas",
                  "Congelados",
                  "Bebidas",
                ].map((tag) => (
                  <Badge key={tag} tone="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <SupplierForm />
        </div>
      </section>
    </>
  );
}
