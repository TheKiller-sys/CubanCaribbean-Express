import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { consume } from "@/lib/rate-limit";
import { audit, notifyAdmins } from "@/lib/audit";
import { contactSchema, formatZodError } from "@/lib/validation/schemas";
import { sendMail } from "@/lib/mailer";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  const limit = consume(`contact:${ip}`, 6, 3600_000);
  if (!limit.ok) {
    return NextResponse.json(
      { message: "Demasiados mensajes desde esta conexión. Inténtalo más tarde." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Cuerpo inválido." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Revisa los datos del formulario.", errors: formatZodError(parsed.error) },
      { status: 422 },
    );
  }

  const data = parsed.data;

  const message = await prisma.contactMessage.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      subject: data.subject,
      message: data.message,
      sourceIp: ip === "unknown" ? null : ip,
    },
  });

  await notifyAdmins({
    title: `Nuevo mensaje de ${data.name}`,
    body: data.subject,
    href: "/admin/mensajes",
  });

  await audit({
    action: "contact.create",
    entity: "ContactMessage",
    entityId: message.id,
    metadata: { subject: data.subject },
    ip: ip === "unknown" ? null : ip,
  });

  await sendMail({
    to: env.mail.salesInbox,
    subject: `[Web] ${data.subject}`,
    text: `${data.name} <${data.email}>\n${data.phone ?? ""}\n\n${data.message}`,
  });

  return NextResponse.json({ id: message.id }, { status: 201 });
}

