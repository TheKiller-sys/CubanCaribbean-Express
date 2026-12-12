import "server-only";

import { env } from "@/lib/env";

/**
 * Adaptador de correo aislado.
 * - MAIL_DRIVER=console → no envía, registra en stdout (desarrollo/demo).
 * - MAIL_DRIVER=smtp    → envía realmente si hay credenciales completas.
 * Nunca se declara un envío exitoso sin que el transporte lo confirme.
 */
export type MailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export type MailResult = {
  delivered: boolean;
  driver: "console" | "smtp" | "disabled";
  error?: string;
  messageId?: string;
};

export async function sendMail(payload: MailPayload): Promise<MailResult> {
  if (env.mail.driver === "smtp") {
    if (!env.mail.host || !env.mail.user || !env.mail.password) {
      return {
        delivered: false,
        driver: "disabled",
        error: "SMTP configurado como driver pero sin credenciales completas.",
      };
    }
    try {
      const nodemailer = await import("nodemailer");
      const transport = nodemailer.createTransport({
        host: env.mail.host,
        port: env.mail.port,
        secure: env.mail.secure,
        auth: { user: env.mail.user, pass: env.mail.password },
      });
      const info = await transport.sendMail({
        from: env.mail.from,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      });
      return { delivered: true, driver: "smtp", messageId: info.messageId };
    } catch (error) {
      return {
        delivered: false,
        driver: "smtp",
        error: error instanceof Error ? error.message : "Error SMTP desconocido",
      };
    }
  }

  console.info("[mail:console]", {
    to: payload.to,
    subject: payload.subject,
    preview: payload.text.slice(0, 180),
  });
  return { delivered: false, driver: "console" };
}

export function quotationReceivedEmail(params: {
  reference: string;
  customerName: string;
  items: number;
}) {
  return {
    subject: `Hemos recibido tu solicitud ${params.reference}`,
    text: [
      `Hola ${params.customerName},`,
      "",
      `Registramos tu solicitud de cotización con referencia ${params.reference} (${params.items} producto(s)).`,
      "Nuestro equipo comercial revisará disponibilidad y condiciones, y te enviará la cotización formal.",
      "",
      "CubanCaribbean Express",
    ].join("\n"),
  };
}
