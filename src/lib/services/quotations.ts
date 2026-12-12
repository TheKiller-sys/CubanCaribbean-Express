import "server-only";

import { prisma } from "@/lib/db";
import { QUOTATION_TRANSITIONS } from "@/lib/constants";
import { makeReference } from "@/lib/utils";
import type { QuotationStatus } from "@prisma/client";

export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
  }
}

export type CreateQuotationInput = {
  customerName: string;
  email: string;
  phone?: string;
  customerType: "COMPANY" | "INDIVIDUAL" | "DISTRIBUTOR" | "RETAIL";
  companyName?: string;
  destination: string;
  comments?: string;
  sourceIp?: string | null;
  items: { productId?: string; sku?: string; quantity: number }[];
};

/**
 * Registra una solicitud de cotización. Los precios NO se confían al cliente:
 * el comercial los fija después, en la fase de revisión.
 */
export async function createQuotationRequest(input: CreateQuotationInput) {
  // Defensa en profundidad: el schema zod ya exige líneas, pero el servicio
  // no debe aceptar cotizaciones vacías venga de donde venga la llamada.
  if (!input.items.length) {
    throw new DomainError(
      "La solicitud debe incluir al menos un producto.",
      "EMPTY_ITEMS",
    );
  }

  const productIds = input.items.map((i) => i.productId).filter((id): id is string => Boolean(id));

  const products = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        select: { id: true, sku: true, name: true, priceCents: true, isQuoteOnly: true },
      })
    : [];

  const byId = new Map(products.map((p) => [p.id, p]));

  const lines = input.items.map((item) => {
    const product = item.productId ? byId.get(item.productId) : undefined;
    if (!product) {
      throw new DomainError(
        "Uno de los productos seleccionados no está disponible.",
        "PRODUCT_UNAVAILABLE",
      );
    }
    return {
      productId: product.id,
      sku: product.sku,
      description: product.name,
      quantity: item.quantity,
      unitPriceCents: product.isQuoteOnly ? 0 : (product.priceCents ?? 0),
      lineTotalCents: product.isQuoteOnly ? 0 : (product.priceCents ?? 0) * item.quantity,
    };
  });

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);

  const customer = await prisma.customer.upsert({
    where: { code: await resolveCustomerCode(input.email) },
    create: {
      code: `CL-${Date.now().toString(36).toUpperCase()}`,
      type: input.customerType,
      status: "PROSPECT",
      name: input.customerName,
      companyName: input.companyName,
      email: input.email,
      phone: input.phone,
      destinationCity: input.destination,
      source: "WEBSITE",
    },
    update: {
      name: input.customerName,
      phone: input.phone ?? undefined,
      companyName: input.companyName ?? undefined,
    },
  });

  const quotation = await prisma.$transaction(async (tx) => {
    const created = await tx.quotation.create({
      data: {
        reference: makeReference("COT"),
        customerId: customer.id,
        customerName: input.customerName,
        email: input.email,
        phone: input.phone,
        customerType: input.customerType,
        companyName: input.companyName,
        destination: input.destination,
        comments: input.comments,
        sourceIp: input.sourceIp ?? null,
        subtotalCents: subtotal,
        totalCents: subtotal,
        status: "RECEIVED",
        items: { create: lines },
        events: {
          create: {
            toStatus: "RECEIVED",
            note: "Solicitud recibida desde el sitio web.",
          },
        },
      },
      include: { items: true },
    });

    await tx.notification.create({
      data: {
        audience: "ADMIN",
        title: `Nueva solicitud ${created.reference}`,
        body: `${input.customerName} · ${lines.length} línea(s) · ${input.destination}`,
        href: `/admin/cotizaciones/${created.id}`,
        level: "INFO",
      },
    });

    await tx.activity.create({
      data: {
        customerId: customer.id,
        type: "QUOTATION_REQUEST",
        subject: `Solicitud ${created.reference}`,
        notes: input.comments ?? null,
      },
    });

    return created;
  });

  return { quotation, customer };
}

async function resolveCustomerCode(email: string) {
  const existing = await prisma.customer.findFirst({ where: { email }, select: { code: true } });
  return existing?.code ?? `CL-TMP-${Date.now().toString(36).toUpperCase()}`;
}

export async function getQuotationDetail(id: string) {
  return prisma.quotation.findUnique({
    where: { id },
    include: {
      items: { include: { product: { select: { slug: true, sku: true, name: true } } } },
      events: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } },
      customer: { include: { contacts: true } },
      assignedTo: { select: { id: true, name: true } },
      orders: true,
    },
  });
}

export async function listQuotations(params: {
  status?: QuotationStatus;
  q?: string;
  page?: number;
  perPage?: number;
}) {
  const page = Math.max(params.page ?? 1, 1);
  const perPage = Math.min(params.perPage ?? 20, 100);

  const where = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.q
      ? {
          OR: [
            { reference: { contains: params.q, mode: "insensitive" as const } },
            { customerName: { contains: params.q, mode: "insensitive" as const } },
            { email: { contains: params.q, mode: "insensitive" as const } },
            { companyName: { contains: params.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.quotation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        _count: { select: { items: true } },
        assignedTo: { select: { name: true } },
      },
    }),
    prisma.quotation.count({ where }),
  ]);

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export function assertTransition(from: QuotationStatus, to: QuotationStatus) {
  const allowed = QUOTATION_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new DomainError(
      `Transición no permitida: ${from} → ${to}.`,
      "INVALID_TRANSITION",
      { from, to },
    );
  }
}

export type UpdateQuotationInput = {
  quotationId: string;
  user: { id: string; email: string };
  status?: QuotationStatus;
  internalNotes?: string;
  validUntil?: string;
  taxPercent?: number;
  shippingCents?: number;
  currency?: string;
  prices?: Record<string, number>;
  note?: string;
};

export async function updateQuotation(input: UpdateQuotationInput) {
  const current = await prisma.quotation.findUnique({
    where: { id: input.quotationId },
    include: { items: true },
  });
  if (!current) throw new DomainError("Cotización no encontrada.", "NOT_FOUND");

  if (input.status && input.status !== current.status) {
    assertTransition(current.status, input.status);
  }

  return prisma.$transaction(async (tx) => {
    let subtotal = current.subtotalCents;

    if (input.prices) {
      let computed = 0;
      for (const item of current.items) {
        const unit = input.prices[item.id];
        if (unit !== undefined && unit !== item.unitPriceCents) {
          await tx.quotationItem.update({
            where: { id: item.id },
            data: { unitPriceCents: unit, lineTotalCents: unit * item.quantity },
          });
        }
        const effective = unit ?? item.unitPriceCents;
        computed += effective * item.quantity;
      }
      subtotal = computed;
    }

    // Si no se envía una tasa, se conserva el impuesto ya fijado: un cambio
    // de estado no debe borrar los importes de una cotización emitida.
    const taxCents =
      input.taxPercent === undefined
        ? current.taxCents
        : Math.round((subtotal * input.taxPercent) / 100);
    const shippingCents = input.shippingCents ?? current.shippingCents;

    const updated = await tx.quotation.update({
      where: { id: current.id },
      data: {
        status: input.status ?? current.status,
        internalNotes: input.internalNotes ?? current.internalNotes,
        validUntil: input.validUntil ? new Date(input.validUntil) : current.validUntil,
        currency: input.currency ?? current.currency,
        subtotalCents: subtotal,
        taxCents,
        shippingCents,
        totalCents: subtotal + taxCents + shippingCents,
        version: input.status && input.status !== current.status ? current.version + 1 : current.version,
        ...(input.status === "QUOTED" && !current.assignedToId
          ? { assignedToId: input.user.id }
          : {}),
      },
    });

    if (input.status && input.status !== current.status) {
      await tx.quotationEvent.create({
        data: {
          quotationId: current.id,
          fromStatus: current.status,
          toStatus: input.status,
          note: input.note ?? null,
          userId: input.user.id,
        },
      });
    }

    return updated;
  });
}

/** Convierte una cotización aceptada en pedido, en una única transacción. */
export async function convertQuotationToOrder(params: {
  quotationId: string;
  userId: string;
}) {
  const quotation = await prisma.quotation.findUnique({
    where: { id: params.quotationId },
    include: { items: true, orders: true },
  });
  if (!quotation) throw new DomainError("Cotización no encontrada.", "NOT_FOUND");
  if (quotation.status !== "ACCEPTED") {
    throw new DomainError("Solo se pueden convertir cotizaciones aceptadas.", "INVALID_STATE");
  }
  if (quotation.orders.length > 0) {
    throw new DomainError("La cotización ya tiene un pedido asociado.", "ALREADY_CONVERTED");
  }
  if (!quotation.customerId) {
    throw new DomainError("La cotización no tiene cliente asociado.", "MISSING_CUSTOMER");
  }

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        reference: makeReference("PED"),
        quotationId: quotation.id,
        customerId: quotation.customerId!,
        status: "CONFIRMED",
        currency: quotation.currency,
        totalCents: quotation.totalCents,
        confirmedAt: new Date(),
        items: {
          create: quotation.items.map((item) => ({
            productId: item.productId,
            description: item.description,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
          })),
        },
      },
    });

    await tx.quotation.update({
      where: { id: quotation.id },
      data: { status: "CONVERTED", version: quotation.version + 1 },
    });

    await tx.quotationEvent.create({
      data: {
        quotationId: quotation.id,
        fromStatus: quotation.status,
        toStatus: "CONVERTED",
        note: `Pedido ${created.reference} creado.`,
        userId: params.userId,
      },
    });

    await tx.customer.update({
      where: { id: quotation.customerId! },
      data: { status: "ACTIVE" },
    });

    return created;
  });

  return order;
}
