import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { consume } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { sendMail, quotationReceivedEmail } from "@/lib/mailer";
import { quotationRequestSchema, formatZodError } from "@/lib/validation/schemas";
import { DomainError, createQuotationRequest } from "@/lib/services/quotations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ip = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "unknown";

export async function POST(request: Request) {
  const h = await headers();
  const clientIp = ip(h);
  const limit = consume(`quotation:${clientIp}`, env.rateLimit.quotationPerHour, 3600_000);
  if (!limit.ok) return NextResponse.json({ message: "Demasiadas solicitudes." }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Cuerpo inválido." }, { status: 400 }); }
  const parsed = quotationRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Revisa los datos.", errors: formatZodError(parsed.error) }, { status: 422 });
  try {
    const validItems = parsed.data.items.filter((i): i is { productId: string; quantity: number } => Boolean(i.productId));
    if (validItems.length === 0) {
      return NextResponse.json(
        { message: "Añade al menos un producto.", errors: { items: "Añade al menos un producto." } },
        { status: 422 },
      );
    }
    const { quotation } = await createQuotationRequest({
      ...parsed.data, sourceIp: clientIp === "unknown" ? null : clientIp,
      items: validItems,
    });
    const email = quotationReceivedEmail({ reference: quotation.reference, customerName: quotation.customerName, items: (quotation as any).items?.length ?? 0 });
    const mail = await sendMail({ to: quotation.email, ...email });
    await audit({ action: "quotation.create", entity: "Quotation", entityId: quotation.id, metadata: { reference: quotation.reference, mail: mail.driver }, ip: clientIp === "unknown" ? null : clientIp });
    return NextResponse.json({ reference: quotation.reference, id: quotation.id, emailDelivered: mail.delivered }, { status: 201 });
  } catch (e) {
    if (e instanceof DomainError) return NextResponse.json({ message: e.message, code: e.code, errors: e.details ?? {} }, { status: 409 });
    console.error("[api/quotations]", e);
    return NextResponse.json({ message: "No pudimos registrar." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const ref = url.searchParams.get("reference");
  if (!ref) return NextResponse.json({ message: "Parámetro 'reference' requerido." }, { status: 400 });
  const [q] = await db.select({ reference: schema.quotations.reference, status: schema.quotations.status, createdAt: schema.quotations.createdAt, currency: schema.quotations.currency, totalCents: schema.quotations.totalCents })
    .from(schema.quotations).where(eq(schema.quotations.reference, ref)).limit(1);
  if (!q) return NextResponse.json({ message: "Referencia no encontrada." }, { status: 404 });
  return NextResponse.json(q);
}
