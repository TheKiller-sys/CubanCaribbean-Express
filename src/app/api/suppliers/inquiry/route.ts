import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { consume } from "@/lib/rate-limit";
import { audit, notifyAdmins } from "@/lib/audit";
import { formatZodError, supplierInquirySchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  const limit = consume(`supplier:${ip}`, 5, 3600_000);
  if (!limit.ok) {
    return NextResponse.json(
      { message: "Demasiados envíos. Inténtalo más tarde." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Cuerpo inválido." }, { status: 400 });
  }

  const parsed = supplierInquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Revisa los datos del formulario.", errors: formatZodError(parsed.error) },
      { status: 422 },
    );
  }

  const inquiry = await prisma.supplierInquiry.create({
    data: {
      companyName: parsed.data.companyName,
      country: parsed.data.country,
      contactName: parsed.data.contactName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      categories: parsed.data.categories,
      message: parsed.data.message,
    },
  });

  await notifyAdmins({
    title: `Propuesta de proveedor: ${parsed.data.companyName}`,
    body: `${parsed.data.country} · ${parsed.data.categories ?? "sin categorías"}`,
    href: "/admin/proveedores",
  });

  await audit({
    action: "supplier.inquiry",
    entity: "SupplierInquiry",
    entityId: inquiry.id,
    metadata: { company: parsed.data.companyName, country: parsed.data.country },
    ip: ip === "unknown" ? null : ip,
  });

  return NextResponse.json({ id: inquiry.id }, { status: 201 });
}
