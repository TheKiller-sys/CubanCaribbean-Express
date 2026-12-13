export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-shell";
import { company } from "@/lib/env";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Tratamiento de datos personales en la plataforma de CubanCaribbean Express.",
  alternates: { canonical: "/privacidad" },
};

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Política de privacidad"
        description="Última actualización: pendiente de revisión legal. Este documento es una base técnica que debe ser validada por asesoría jurídica antes de su publicación definitiva."
        breadcrumbs={[{ label: "Privacidad" }]}
      />

      <section className="bg-white py-14">
        <div className="container max-w-3xl">
          <div className="prose-editorial">
            <h2>1. Responsable del tratamiento</h2>
            <p>
              {company.legalName}, con correo de contacto {company.email}. Los datos de identificación
              fiscal y domicilio legal se publicarán una vez verificados.
            </p>

            <h2>2. Datos que recopilamos</h2>
            <ul>
              <li>Datos de contacto aportados en formularios: nombre, correo, teléfono, empresa.</li>
              <li>Contenido de la solicitud de cotización: productos, cantidades y destino.</li>
              <li>Datos técnicos de la conexión: dirección IP y agente de usuario, con fines de seguridad.</li>
            </ul>

            <h2>3. Finalidad</h2>
            <ul>
              <li>Atender solicitudes comerciales y emitir cotizaciones.</li>
              <li>Gestionar la relación comercial y el seguimiento de operaciones.</li>
              <li>Prevenir abuso, fraude y ataques a la plataforma.</li>
            </ul>

            <h2>4. Base jurídica</h2>
            <p>
              Consentimiento del interesado al enviar el formulario, e interés legítimo en la seguridad
              de la plataforma y la gestión de la relación comercial.
            </p>

            <h2>5. Conservación</h2>
            <p>
              Los datos se conservan durante el tiempo necesario para atender la solicitud y, si existe
              relación comercial, durante los plazos legales aplicables.
            </p>

            <h2>6. Destinatarios</h2>
            <p>
              No se ceden datos a terceros salvo obligación legal o proveedores tecnológicos que actúan
              como encargados del tratamiento bajo contrato.
            </p>

            <h2>7. Derechos</h2>
            <p>
              Puedes solicitar acceso, rectificación, supresión y oposición escribiendo a{" "}
              {company.email}. Responderemos en el plazo legal aplicable.
            </p>

            <h2>8. Seguridad</h2>
            <p>
              Aplicamos control de acceso basado en roles, registro de auditoría, cifrado en tránsito y
              almacenamiento con contraseñas protegidas mediante Argon2id.
            </p>

            <h2>9. Cookies</h2>
            <p>
              La plataforma usa cookies técnicas estrictamente necesarias para mantener la sesión
              administrativa. No se utilizan cookies publicitarias sin consentimiento.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
