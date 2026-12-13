export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { SectionHeading } from "@/components/ui/section";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VALUES } from "@/lib/content/site";
import { IMPORT_STAGES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "La empresa",
  description:
    "Quiénes somos, misión, visión, valores y actividades comerciales de CubanCaribbean Express: importación y distribución para Cuba.",
  alternates: { canonical: "/empresa" },
};

export default function CompanyPage() {
  return (
    <>
      <PageHero
        eyebrow="La compañía"
        title="Importación y distribución con estándar corporativo"
        description="Somos una importadora y distribuidora dedicada al abastecimiento de electrodomésticos y alimentos para el mercado cubano, con control documental y trazabilidad operativa."
        breadcrumbs={[{ label: "Empresa" }]}
      />

      <section className="bg-white py-16 lg:py-20">
        <div className="container grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal>
            <div>
              <p className="eyebrow">Identidad</p>
              <h2 className="mt-3 font-display text-display-md font-semibold text-navy-900">
                Una operación construida sobre rigor, no sobre promesas.
              </h2>
              <div className="prose-editorial mt-5">
                <p>
                  Nuestra actividad combina dos naturalezas distintas de producto con un mismo estándar
                  de control: electrodomésticos, donde la ficha técnica y la compatibilidad eléctrica son
                  críticas; y alimentos, donde lo determinante es la cadena de frío, el lote y la vida útil.
                </p>
                <p>
                  Trabajamos con proveedores internacionales evaluados por documentación y capacidad,
                  coordinamos el transporte y la gestión aduanera a través de operadores autorizados, y
                  mantenemos registro auditable de cada movimiento de inventario.
                </p>
              </div>
            </div>
          </Reveal>

          <Stagger className="grid gap-4 sm:grid-cols-2">
            {[
              {
                title: "Misión",
                body: "Abastecer el mercado cubano con electrodomésticos y alimentos de procedencia verificable, gestionando la complejidad documental y logística para que el cliente reciba certeza operativa.",
              },
              {
                title: "Visión",
                body: "Ser la referencia en importación y distribución para Cuba por consistencia operativa, transparencia comercial y calidad del dato técnico.",
              },
              {
                title: "Actividad comercial",
                body: "Importación directa, distribución mayorista y suministro a comercios, con condiciones diferenciadas para distribuidores.",
              },
              {
                title: "Relación con proveedores",
                body: "Homologación documental, evaluación de capacidad y seguimiento de desempeño por operación.",
              },
            ].map((block) => (
              <StaggerItem key={block.title}>
                <div className="h-full rounded-xl border border-silver-200 bg-silver-50/60 p-6">
                  <p className="font-display text-lg font-semibold text-navy-900">{block.title}</p>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-silver-600">{block.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="border-y border-silver-200 bg-silver-50/60 py-16 lg:py-20">
        <div className="container">
          <SectionHeading eyebrow="Valores" title="Lo que no negociamos" />
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value, index) => (
              <Reveal key={value.title} delay={index * 0.05}>
                <div className="h-full rounded-xl border border-silver-200 bg-white p-6">
                  <p className="font-display text-lg font-semibold text-navy-900">{value.title}</p>
                  <p className="mt-2 text-[0.875rem] leading-relaxed text-silver-600">
                    {value.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 lg:py-20">
        <div className="container grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading
              eyebrow="Trayectoria"
              title="Historia"
              description="La información histórica verificable de la compañía se publica cuando existe respaldo documental. No publicamos hitos sin sustento."
            />
            <div className="mt-8 space-y-6 border-l-2 border-silver-200 pl-6">
              {[
                { period: "Origen", text: "Constitución de la actividad de importación y distribución." },
                { period: "Consolidación", text: "Estructuración de las divisiones de electrodomésticos y alimentos." },
                { period: "Digitalización", text: "Plataforma de catálogo, cotización y control de inventario." },
              ].map((item) => (
                <div key={item.period} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full bg-electric-500 ring-4 ring-white" />
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-silver-500">
                    {item.period}
                  </p>
                  <p className="mt-1 text-[0.9375rem] text-navy-800">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <SectionHeading
              eyebrow="Certificaciones"
              title="Credenciales verificables"
              description="Esta plataforma no declara certificaciones, licencias ni autorizaciones que no puedan acreditarse documentalmente."
            />
            <div className="mt-8 rounded-xl border border-dashed border-silver-300 bg-silver-50/60 p-6">
              <Badge tone="warning">Pendiente de verificación</Badge>
              <p className="mt-3 text-[0.875rem] leading-relaxed text-silver-600">
                Los campos de registro mercantil, licencias de importación y certificaciones se
                incorporarán aquí una vez validados. Mientras tanto, no se muestran datos inventados.
              </p>
              <ul className="mt-4 space-y-2 text-[0.8125rem] text-silver-600">
                <li>· Registro comercial: pendiente de carga</li>
                <li>· Licencia de importación: pendiente de carga</li>
                <li>· Certificaciones de producto: dependen del proveedor</li>
              </ul>
            </div>
            <ButtonLink href="/contacto" variant="secondary" className="mt-6">
              Solicitar documentación
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="surface-dark py-16 lg:py-20">
        <div className="container">
          <SectionHeading
            invert
            eyebrow="Operación"
            title="Cómo trabajamos"
            description="Ocho etapas con responsable y punto de control definido."
          />
          <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
            {IMPORT_STAGES.map((stage) => (
              <div key={stage.step} className="border-t border-white/15 pt-4">
                <p className="font-mono text-[0.6875rem] tracking-[0.16em] text-cyan-300">{stage.step}</p>
                <p className="mt-2 text-[0.9375rem] font-medium text-white">{stage.title}</p>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-silver-400">
                  {stage.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
