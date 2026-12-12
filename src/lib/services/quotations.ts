import { and, desc, eq, count, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { QUOTATION_TRANSITIONS } from "@/lib/constants";
import { makeReference } from "@/lib/utils";
import type { QuotationStatus } from "@/lib/db/schema";

export class DomainError extends Error {
  constructor(message: string, public readonly code: string, public readonly details?: Record<string, string>) {
    super(message);
  }
}

export type CreateQuotationInput = {
  customerName: string; email: string; phone?: string;
  customerType: "COMPANY" | "INDIVIDUAL" | "DISTRIBUTOR" | "RETAIL";
  companyName?: string; destination: string; comments?: string;
  sourceIp?: string | null;
  items: { productId?: string; sku?: string; quantity: number }[];
};

export async function createQuotationRequest(input: CreateQuotationInput) {
  if (!input.items.length) throw new DomainError("La solicitud debe incluir al menos un producto.", "EMPTY_ITEMS");

  const productIds = input.items.map((i) => i.productId).filter(Boolean) as string[];
  const products = productIds.length
    ? await db.select().from(schema.products).where(and(eq(schema.products.isActive, true)))
    : [];
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines = input.items.map((item) => {
    const p = item.productId ? byId.get(item.productId) : undefined;
    if (!p) throw new DomainError("Uno de los productos seleccionados no está disponible.", "PRODUCT_UNAVAILABLE");
    const unit = p.isQuoteOnly ? 0 : (p.priceCents ?? 0);
    return {
      productId: p.id, sku: p.sku, description: p.name, quantity: item.quantity,
      unitPriceCents: unit, lineTotalCents: unit * item.quantity,
    };
  });

  const subtotal = lines.reduce((s, l) => s + l.lineTotalCents, 0);

  const [existing] = await db.select().from(schema.customers).where(eq(schema.customers.email, input.email)).limit(1);
  let customer;
  if (existing) {
    await db.update(schema.customers).set({
      name: input.customerName,
      phone: input.phone ?? existing.phone,
      companyName: input.companyName ?? existing.companyName,
      updatedAt: new Date(),
    }).where(eq(schema.customers.id, existing.id));
    customer = existing;
  } else {
    customer = (await db.insert(schema.customers).values({
      code: `CL-${Date.now().toString(36).toUpperCase()}`,
      type: input.customerType, status: "PROSPECT",
      name: input.customerName, companyName: input.companyName,
      email: input.email, phone: input.phone,
      destinationCity: input.destination, source: "WEBSITE",
    }).returning())[0];
  }

  const quotation = (await db.insert(schema.quotations).values({
    reference: makeReference("COT"), customerId: customer.id,
    customerName: input.customerName, email: input.email, phone: input.phone,
    customerType: input.customerType, companyName: input.companyName,
    destination: input.destination, comments: input.comments,
    sourceIp: input.sourceIp ?? null,
    subtotalCents: subtotal, totalCents: subtotal, status: "RECEIVED",
  }).returning())[0];

  await db.insert(schema.quotationItems).values(lines.map((l) => ({ ...l, quotationId: quotation.id })));
  await db.insert(schema.quotationEvents).values({
    quotationId: quotation.id, toStatus: "RECEIVED", note: "Solicitud recibida desde el sitio web.",
  });
  await db.insert(schema.notifications).values({
    audience: "ADMIN", title: `Nueva solicitud ${quotation.reference}`,
    body: `${input.customerName} · ${lines.length} línea(s) · ${input.destination}`,
    href: `/admin/cotizaciones/${quotation.id}`, level: "INFO",
  });
  await db.insert(schema.activities).values({
    customerId: customer.id, type: "QUOTATION_REQUEST",
    subject: `Solicitud ${quotation.reference}`, notes: input.comments ?? null,
  });

  const items = await db.select().from(schema.quotationItems).where(eq(schema.quotationItems.quotationId, quotation.id));
  return { quotation: { ...quotation, items }, customer };
}

export async function getQuotationDetail(id: string) {
  const [q] = await db.select().from(schema.quotations).where(eq(schema.quotations.id, id)).limit(1);
  if (!q) return null;

  const rawItems = await db.select().from(schema.quotationItems).where(eq(schema.quotationItems.quotationId, id));
  const productIds = rawItems.map((i) => i.productId).filter((v): v is string => Boolean(v));
  const prods = productIds.length
    ? await db.select({ id: schema.products.id, slug: schema.products.slug, sku: schema.products.sku, name: schema.products.name })
        .from(schema.products).where(inArray(schema.products.id, productIds))
    : [];
  const prodById = new Map(prods.map((p) => [p.id, p]));
  const items = rawItems.map((i) => ({ ...i, product: i.productId ? prodById.get(i.productId) ?? null : null }));

  const rawEvents = await db.select().from(schema.quotationEvents).where(eq(schema.quotationEvents.quotationId, id)).orderBy(desc(schema.quotationEvents.createdAt));
  const userIds = rawEvents.map((e) => e.userId).filter((v): v is string => Boolean(v));
  const users = userIds.length
    ? await db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users).where(inArray(schema.users.id, userIds))
    : [];
  const userById = new Map(users.map((u) => [u.id, u]));
  const events = rawEvents.map((e) => ({ ...e, user: e.userId ? userById.get(e.userId) ?? null : null }));

  const orders = await db.select().from(schema.orders).where(eq(schema.orders.quotationId, id));
  const assignedTo = q.assignedToId
    ? (await db.select({ name: schema.users.name }).from(schema.users).where(eq(schema.users.id, q.assignedToId)).limit(1))[0] ?? null
    : null;
  return { ...q, items, events, orders, customer: null, assignedTo };
}

export async function listQuotations(params: { status?: QuotationStatus; q?: string; page?: number; perPage?: number }) {
  const page = Math.max(params.page ?? 1, 1);
  const perPage = Math.min(params.perPage ?? 20, 100);
  const conditions = [];
  if (params.status) conditions.push(eq(schema.quotations.status, params.status));
  const where = conditions.length ? and(...conditions) : undefined;
  const rows = await db.select().from(schema.quotations).where(where).orderBy(desc(schema.quotations.createdAt)).limit(perPage).offset((page - 1) * perPage);
  const [{ value: total }] = await db.select({ value: count() }).from(schema.quotations).where(where);
  return { items: rows.map((q) => ({ ...q, _count: { items: 0 }, assignedTo: null })), total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export function assertTransition(from: QuotationStatus, to: QuotationStatus) {
  const allowed = QUOTATION_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) throw new DomainError(`Transición no permitida: ${from} → ${to}.`, "INVALID_TRANSITION", { from, to });
}

export type UpdateQuotationInput = {
  quotationId: string; user: { id: string; email: string };
  status?: QuotationStatus; internalNotes?: string; validUntil?: string;
  taxPercent?: number; shippingCents?: number; currency?: string;
  prices?: Record<string, number>; note?: string;
};

export async function updateQuotation(input: UpdateQuotationInput) {
  const [current] = await db.select().from(schema.quotations).where(eq(schema.quotations.id, input.quotationId)).limit(1);
  if (!current) throw new DomainError("Cotización no encontrada.", "NOT_FOUND");
  if (input.status && input.status !== current.status) assertTransition(current.status, input.status);

  const items = await db.select().from(schema.quotationItems).where(eq(schema.quotationItems.quotationId, current.id));
  let subtotal = current.subtotalCents;
  if (input.prices) {
    let computed = 0;
    for (const it of items) {
      const unit = input.prices[it.id];
      if (unit !== undefined && unit !== it.unitPriceCents) {
        await db.update(schema.quotationItems).set({ unitPriceCents: unit, lineTotalCents: unit * it.quantity }).where(eq(schema.quotationItems.id, it.id));
      }
      computed += (unit ?? it.unitPriceCents) * it.quantity;
    }
    subtotal = computed;
  }
  const taxCents = input.taxPercent === undefined ? current.taxCents : Math.round((subtotal * input.taxPercent) / 100);
  const shippingCents = input.shippingCents ?? current.shippingCents;
  const status = input.status ?? current.status;
  const version = input.status && input.status !== current.status ? current.version + 1 : current.version;

  await db.update(schema.quotations).set({
    status, internalNotes: input.internalNotes ?? current.internalNotes,
    validUntil: input.validUntil ? new Date(input.validUntil) : current.validUntil,
    currency: input.currency ?? current.currency,
    subtotalCents: subtotal, taxCents, shippingCents, totalCents: subtotal + taxCents + shippingCents,
    version, updatedAt: new Date(),
    ...(status === "QUOTED" && !current.assignedToId ? { assignedToId: input.user.id } : {}),
  }).where(eq(schema.quotations.id, current.id));

  if (input.status && input.status !== current.status) {
    await db.insert(schema.quotationEvents).values({
      quotationId: current.id, fromStatus: current.status, toStatus: input.status,
      note: input.note ?? null, userId: input.user.id,
    });
  }
  const [updated] = await db.select().from(schema.quotations).where(eq(schema.quotations.id, current.id));
  return updated;
}

export async function convertQuotationToOrder(params: { quotationId: string; userId: string }) {
  const [q] = await db.select().from(schema.quotations).where(eq(schema.quotations.id, params.quotationId)).limit(1);
  if (!q) throw new DomainError("Cotización no encontrada.", "NOT_FOUND");
  if (q.status !== "ACCEPTED") throw new DomainError("Solo se pueden convertir cotizaciones aceptadas.", "INVALID_STATE");
  const existing = await db.select().from(schema.orders).where(eq(schema.orders.quotationId, q.id));
  if (existing.length) throw new DomainError("La cotización ya tiene un pedido asociado.", "ALREADY_CONVERTED");
  if (!q.customerId) throw new DomainError("La cotización no tiene cliente asociado.", "MISSING_CUSTOMER");

  const items = await db.select().from(schema.quotationItems).where(eq(schema.quotationItems.quotationId, q.id));
  const order = (await db.insert(schema.orders).values({
    reference: makeReference("PED"), quotationId: q.id, customerId: q.customerId,
    status: "CONFIRMED", currency: q.currency, totalCents: q.totalCents,
    confirmedAt: new Date(),
  }).returning())[0];

  await db.insert(schema.orderItems).values(items.map((i) => ({
    orderId: order.id, productId: i.productId, description: i.description,
    quantity: i.quantity, unitPriceCents: i.unitPriceCents,
  })));
  await db.update(schema.quotations).set({ status: "CONVERTED", version: q.version + 1 }).where(eq(schema.quotations.id, q.id));
  await db.insert(schema.quotationEvents).values({
    quotationId: q.id, fromStatus: q.status, toStatus: "CONVERTED",
    note: `Pedido ${order.reference} creado.`, userId: params.userId,
  });
  await db.update(schema.customers).set({ status: "ACTIVE" }).where(eq(schema.customers.id, q.customerId));
  return order;
}
