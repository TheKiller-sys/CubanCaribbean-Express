import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { consume } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { sendMail, quotationReceivedEmail } from "@/lib/mailer";
import { quotationRequestSchema, formatZodError } from "@/lib/validation/schemas";
import { DomainError, createQuotationRequest } from "@/lib/services/quotations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clientIp(h: Headers) {
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "unknown"
  );
}

export async function POST(request: Request) {
  const h = await headers();
  const ip = clientIp(h);

  const limit = consume(`quotation:${ip}`, env.rateLimit.quotationPerHour, 3600_000);
  if (!limit.ok) {
    return NextResponse.json(
      {
        message: "Demasiadas solicitudes desde esta conexión. Inténtalo más tarde.",
        retryAfter: limit.retryAfterSeconds,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Cuerpo de la petición inválido." }, { status: 400 });
  }

  const parsed = quotationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Revisa los datos del formulario.", errors: formatZodError(parsed.error) },
      { status: 422 },
    );
  }

  try {
    const { quotation } = await createQuotationRequest({
      ...parsed.data,
      sourceIp: ip === "unknown" ? null : ip,
      items: parsed.data.items.filter(
        (item): item is { productId: string; quantity: number } => Boolean(item.productId),
      ),
    });

    const email = quotationReceivedEmail({
      reference: quotation.reference,
      customerName: quotation.customerName,
      items: quotation.items.length,
    });
    const mail = await sendMail({ to: quotation.email, ...email });

    await audit({
      action: "quotation.create",
      entity: "Quotation",
      entityId: quotation.id,
      metadata: { reference: quotation.reference, items: quotation.items.length, mail: mail.driver },
      ip: ip === "unknown" ? null : ip,
      userAgent: h.get("user-agent"),
    });

    return NextResponse.json(
      {
        reference: quotation.reference,
        id: quotation.id,
        emailDelivered: mail.delivered,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof DomainError) {
      return NextResponse.json(
        { message: error.message, code: error.code, errors: error.details ?? {} },
        { status: 409 },
      );
    }
    console.error("[api/quotations] error", error);
    return NextResponse.json(
      { message: "No pudimos registrar la solicitud. Inténtalo de nuevo." },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get("reference");
  if (!reference) {
    return NextResponse.json(
      { message: "Parámetro 'reference' requerido." },
      { status: 400 },
    );
  }

  // Consulta pública limitada: solo estado y fecha, sin datos personales completos.
  const quotation = await prisma.quotation.findUnique({
    where: { reference },
    select: { reference: true, status: true, createdAt: true, currency: true, totalCents: true },
  });

  if (!quotation) {
    return NextResponse.json({ message: "Referencia no encontrada." }, { status: 404 });
  }

  return NextResponse.json(quotation);
}
