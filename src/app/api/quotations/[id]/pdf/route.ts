import { NextResponse } from "next/server";

import { getQuotationDetail } from "@/lib/services/quotations";
import { buildQuotationPdf } from "@/lib/pdf/quotation";
import { requirePermission } from "@/lib/auth/session";
import { audit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requirePermission("quotations:read");
  } catch {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const quotation = await getQuotationDetail(id);
  if (!quotation) {
    return NextResponse.json({ message: "Cotización no encontrada." }, { status: 404 });
  }

  const pdf = await buildQuotationPdf({
    reference: quotation.reference,
    createdAt: quotation.createdAt,
    validUntil: quotation.validUntil,
    customerName: quotation.customerName,
    companyName: quotation.companyName,
    email: quotation.email,
    phone: quotation.phone,
    destination: quotation.destination,
    currency: quotation.currency,
    subtotalCents: quotation.subtotalCents,
    taxCents: quotation.taxCents,
    shippingCents: quotation.shippingCents,
    totalCents: quotation.totalCents,
    comments: quotation.comments,
    items: quotation.items.map((item) => ({
      sku: item.sku,
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
    })),
  });

  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: "quotation.pdf",
    entity: "Quotation",
    entityId: quotation.id,
    metadata: { reference: quotation.reference },
  });

  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="cotizacion-${quotation.reference}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
