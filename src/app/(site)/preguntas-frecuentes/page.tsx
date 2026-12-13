export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { FAQS } from "@/lib/content/site";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description:
    "Respuestas sobre cotizaciones, precios, compatibilidad eléctrica, documentación sanitaria, cobertura y pagos.",
  alternates: { canonical: "/preguntas-frecuentes" },
};

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero
        eyebrow="Ayuda"
        title="Preguntas frecuentes"
        description="Lo que realmente necesitas saber antes de cotizar con nosotros."
        breadcrumbs={[{ label: "Preguntas frecuentes" }]}
      />

      <section className="bg-white py-16">
        <div className="container max-w-3xl">
          <div className="divide-y divide-silver-200 border-y border-silver-200">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                  <span className="text-[0.9375rem] font-medium text-navy-900">{faq.question}</span>
                  <span className="mt-1 shrink-0 text-silver-400 transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-[0.875rem] leading-relaxed text-silver-600">{faq.answer}</p>
              </details>
            ))}
          </div>

          <div className="mt-10 rounded-xl border border-silver-200 bg-silver-50/60 p-6 text-center">
            <p className="text-[0.9375rem] font-medium text-navy-900">¿No encuentras tu respuesta?</p>
            <p className="mt-1 text-[0.8125rem] text-silver-600">
              Escribe al equipo comercial con el detalle de tu caso.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <ButtonLink href="/contacto" variant="secondary">
                Contactar
              </ButtonLink>
              <ButtonLink href="/cotizacion">Cotizar</ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
