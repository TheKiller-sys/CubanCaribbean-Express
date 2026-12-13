export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { SectionHeading } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import { COVERAGE_REGIONS } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Cobertura",
  description: "Cobertura de distribución en Cuba: provincias con entrega activa y condicionada.",
  alternates: { canonical: "/cobertura" },
};

export default function CoveragePage() {
  const active = COVERAGE_REGIONS.filter((r) => r.status === "activa");
  const conditional = COVERAGE_REGIONS.filter((r) => r.status === "condicionada");

  return (
    <>
      <PageHero
        eyebrow="Cobertura"
        title="Dónde entregamos"
        description="La cobertura se confirma por pedido según volumen, destino y disponibilidad logística. Las provincias condicionadas requieren validación previa."
        breadcrumbs={[{ label: "Cobertura" }]}
      />

      <section className="bg-white py-16">
        <div className="container grid gap-10 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-navy-900">Cobertura activa</h2>
              <Badge tone="success">{active.length}</Badge>
            </div>
            <ul className="mt-5 divide-y divide-emerald-200/60">
              {active.map((region) => (
                <li key={region.name} className="py-3">
                  <p className="text-[0.9375rem] font-medium text-navy-900">{region.name}</p>
                  <p className="mt-0.5 text-[0.8125rem] text-silver-600">{region.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-navy-900">
                Cobertura condicionada
              </h2>
              <Badge tone="warning">{conditional.length}</Badge>
            </div>
            <ul className="mt-5 divide-y divide-amber-200/60">
              {conditional.map((region) => (
                <li key={region.name} className="py-3">
                  <p className="text-[0.9375rem] font-medium text-navy-900">{region.name}</p>
                  <p className="mt-0.5 text-[0.8125rem] text-silver-600">{region.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t border-silver-200 bg-silver-50/60 py-14">
        <div className="container">
          <SectionHeading
            eyebrow="Transparencia"
            title="Cómo leemos la cobertura"
            description="No publicamos un mapa de entregas garantizadas: publicamos el estado real de cada provincia para que la cotización refleje la capacidad operativa."
          />
        </div>
      </section>
    </>
  );
}
