export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { company } from "@/lib/env";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de uso de la plataforma y del proceso de cotización comercial.",
  alternates: { canonical: "/terminos" },
};

export default function TermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Términos y condiciones"
        description="Documento base pendiente de validación jurídica. No constituye por sí mismo una oferta comercial vinculante."
        breadcrumbs={[{ label: "Términos" }]}
      />

      <section className="bg-white py-14">
        <div className="container max-w-3xl">
          <div className="prose-editorial">
            <h2>1. Objeto</h2>
            <p>
              Estos términos regulan el uso de la plataforma de {company.legalName} y el proceso de
              solicitud de cotización. La cotización formal emitida por escrito prevalece sobre cualquier
              información publicada en el sitio.
            </p>

            <h2>2. Información del catálogo</h2>
            <p>
              Las fichas de producto son informativas. Las especificaciones técnicas dependen de la
              documentación del fabricante. La disponibilidad mostrada es referencial y se confirma en la
              cotización.
            </p>

            <h2>3. Cotizaciones</h2>
            <ul>
              <li>La solicitud no constituye un pedido en firme.</li>
              <li>La cotización tiene la validez indicada en el documento emitido.</li>
              <li>Los precios están sujetos a disponibilidad y condiciones de flete.</li>
            </ul>

            <h2>4. Compatibilidad eléctrica</h2>
            <p>
              Es responsabilidad del cliente verificar la compatibilidad eléctrica del equipo con su
              instalación. No se asume compatibilidad por marca, categoría o modelo similar.
            </p>

            <h2>5. Productos alimentarios</h2>
            <p>
              Las condiciones de almacenamiento y vida útil indicadas deben respetarse desde la recepción.
              El cliente asume la responsabilidad sobre la conservación posterior a la entrega.
            </p>

            <h2>6. Precios y pagos</h2>
            <p>
              El pago en línea no está habilitado. Las condiciones de pago se acuerdan en la cotización y
              quedan sujetas a validación comercial, bancaria y regulatoria.
            </p>

            <h2>7. Plazos y entrega</h2>
            <p>
              Los plazos comunicados son estimaciones operativas. La coordinación aduanera depende de
              terceros autorizados y de la normativa vigente en cada momento.
            </p>

            <h2>8. Propiedad intelectual</h2>
            <p>
              Los contenidos, marca y diseño de la plataforma son titularidad de {company.legalName}.
              Las marcas de producto pertenecen a sus respectivos titulares.
            </p>

            <h2>9. Limitación de responsabilidad</h2>
            <p>
              La plataforma se ofrece &quot;tal cual&quot;. No se garantiza disponibilidad ininterrumpida
              del servicio ni ausencia total de errores en la información publicada.
            </p>

            <h2>10. Legislación aplicable</h2>
            <p>
              La legislación aplicable y jurisdicción competente se definirán conforme a la estructura
              legal de la compañía, pendiente de validación jurídica.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
