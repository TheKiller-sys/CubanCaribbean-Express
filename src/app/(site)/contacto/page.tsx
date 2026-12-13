export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { ContactForm } from "@/components/site/contact-form";
import { company, isPlaceholder } from "@/lib/env";
import { Mail, MapPin, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contacta al equipo comercial de CubanCaribbean Express para consultas de importación y distribución.",
  alternates: { canonical: "/contacto" },
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contacto"
        title="Hablemos de tu operación"
        description="Escríbenos con el detalle de lo que necesitas. Respondemos con información concreta, no con respuestas genéricas."
        breadcrumbs={[{ label: "Contacto" }]}
      />

      <section className="bg-white py-16">
        <div className="container grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <h2 className="font-display text-xl font-semibold text-navy-900">Datos de contacto</h2>
            <ul className="mt-6 space-y-5">
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy-700">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[0.75rem] uppercase tracking-[0.1em] text-silver-500">Correo</p>
                  <a href={`mailto:${company.email}`} className="text-[0.9375rem] text-navy-900 hover:text-electric-700">
                    {company.email}
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy-700">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[0.75rem] uppercase tracking-[0.1em] text-silver-500">Teléfono</p>
                  <p className="text-[0.9375rem] text-navy-900">{company.phone}</p>
                  {isPlaceholder(company.phone) && (
                    <p className="mt-0.5 text-[0.75rem] text-silver-500">
                      Dato pendiente de verificación
                    </p>
                  )}
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy-700">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[0.75rem] uppercase tracking-[0.1em] text-silver-500">Dirección</p>
                  <p className="text-[0.9375rem] text-navy-900">{company.address}</p>
                </div>
              </li>
            </ul>

            <div className="mt-8 rounded-xl border border-silver-200 bg-silver-50/60 p-5">
              <p className="text-[0.8125rem] font-semibold text-navy-900">Canales activos</p>
              <ul className="mt-3 space-y-1.5 text-[0.8125rem] text-silver-600">
                <li>· Formulario web (operativo)</li>
                <li>· Correo corporativo (operativo)</li>
                <li>· WhatsApp Business (pendiente de configuración)</li>
              </ul>
            </div>
          </div>

          <ContactForm />
        </div>
      </section>
    </>
  );
}
