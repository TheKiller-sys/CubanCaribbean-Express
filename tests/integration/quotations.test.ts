import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import {
  convertQuotationToOrder,
  createQuotationRequest,
  DomainError,
  updateQuotation,
} from "@/lib/services/quotations";
import {
  createCategory,
  createProduct,
  createUser,
  resetDatabase,
} from "../helpers/fixtures";

let category: { id: string };
let salesUser: { id: string; email: string };

beforeEach(async () => {
  await resetDatabase();
  category = await createCategory();
  salesUser = await createUser({ role: "SALES", name: "Comercial de prueba" });
});

const requestFor = (productIds: string[], overrides: Record<string, unknown> = {}) => ({
  customerName: "Cliente de Prueba",
  email: "cliente@example.com",
  phone: "+53 5555 0000",
  customerType: "COMPANY" as const,
  companyName: "Importadora Prueba S.A.",
  destination: "La Habana",
  comments: "Solicitud generada por test.",
  items: productIds.map((productId) => ({ productId, quantity: 2 })),
  ...overrides,
});

describe("createQuotationRequest — persistencia", () => {
  it("crea la solicitud en estado RECEIVED con referencia única", async () => {
    const product = await createProduct({ categoryId: category.id });

    const { quotation } = await createQuotationRequest(requestFor([product.id]));

    expect(quotation.status).toBe("RECEIVED");
    expect(quotation.reference).toMatch(/^COT-[A-Z0-9]{3,10}$/);

    const persisted = await prisma.quotation.findUnique({ where: { id: quotation.id } });
    expect(persisted).not.toBeNull();
  });

  it("genera referencias distintas para solicitudes distintas", async () => {
    const product = await createProduct({ categoryId: category.id });

    const a = await createQuotationRequest(requestFor([product.id], { email: "a@example.com" }));
    const b = await createQuotationRequest(requestFor([product.id], { email: "b@example.com" }));

    expect(a.quotation.reference).not.toBe(b.quotation.reference);
  });

  it("persiste los datos de contacto declarados por el cliente", async () => {
    const product = await createProduct({ categoryId: category.id });

    const { quotation } = await createQuotationRequest(
      requestFor([product.id], {
        customerName: "María López",
        email: "maria@example.com",
        companyName: "Comercial López",
        destination: "Santiago de Cuba",
        comments: "Entregar en dos partidas.",
      }),
    );

    expect(quotation).toMatchObject({
      customerName: "María López",
      email: "maria@example.com",
      companyName: "Comercial López",
      destination: "Santiago de Cuba",
      comments: "Entregar en dos partidas.",
    });
  });

  it("registra el evento inicial del flujo", async () => {
    const product = await createProduct({ categoryId: category.id });
    const { quotation } = await createQuotationRequest(requestFor([product.id]));

    const events = await prisma.quotationEvent.findMany({ where: { quotationId: quotation.id } });

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ fromStatus: null, toStatus: "RECEIVED" });
  });

  it("notifica al equipo comercial con un enlace al detalle", async () => {
    const product = await createProduct({ categoryId: category.id });
    const { quotation } = await createQuotationRequest(requestFor([product.id]));

    const notification = await prisma.notification.findFirst({ where: { audience: "ADMIN" } });

    expect(notification).not.toBeNull();
    expect(notification?.title).toContain(quotation.reference);
    expect(notification?.href).toBe(`/admin/cotizaciones/${quotation.id}`);
  });

  it("deja constancia de la actividad en el CRM", async () => {
    const product = await createProduct({ categoryId: category.id });
    const { quotation, customer } = await createQuotationRequest(requestFor([product.id]));

    const activity = await prisma.activity.findFirst({ where: { type: "QUOTATION_REQUEST" } });

    expect(activity).not.toBeNull();
    expect(activity?.customerId).toBe(customer.id);
    expect(activity?.subject).toContain(quotation.reference);
  });
});

describe("createQuotationRequest — precios", () => {
  it("toma el precio de la base de datos, no del cliente", async () => {
    const product = await createProduct({ categoryId: category.id, priceCents: 15_000 });

    // El cliente intenta imponer un precio manipulando el payload.
    const { quotation } = await createQuotationRequest(
      requestFor([product.id], {
        items: [{ productId: product.id, quantity: 3, unitPriceCents: 1 }],
      }),
    );

    const item = await prisma.quotationItem.findFirst({ where: { quotationId: quotation.id } });

    expect(item?.unitPriceCents).toBe(15_000);
    expect(item?.lineTotalCents).toBe(45_000);
    expect(await prisma.quotation.findUnique({ where: { id: quotation.id } })).toMatchObject({
      subtotalCents: 45_000,
      totalCents: 45_000,
    });
  });

  it("deja a cero las líneas de productos solo-cotización", async () => {
    const quoteOnly = await createProduct({
      categoryId: category.id,
      priceCents: 99_000,
      isQuoteOnly: true,
    });

    const { quotation } = await createQuotationRequest(requestFor([quoteOnly.id]));

    const item = await prisma.quotationItem.findFirst({ where: { quotationId: quotation.id } });

    expect(item?.unitPriceCents).toBe(0);
    expect(item?.lineTotalCents).toBe(0);
    expect(quotation.subtotalCents).toBe(0);
  });

  it("suma varias líneas correctamente", async () => {
    const a = await createProduct({ categoryId: category.id, priceCents: 1_000 });
    const b = await createProduct({ categoryId: category.id, priceCents: 2_500 });

    const { quotation } = await createQuotationRequest({
      ...requestFor([]),
      items: [
        { productId: a.id, quantity: 3 },
        { productId: b.id, quantity: 2 },
      ],
    });

    // 3*1000 + 2*2500 = 8000
    expect(quotation.subtotalCents).toBe(8_000);
    expect(quotation.totalCents).toBe(8_000);
  });

  it("trata un producto sin precio como línea a cero", async () => {
    const sinPrecio = await createProduct({
      categoryId: category.id,
      priceCents: null,
      isQuoteOnly: false,
    });

    const { quotation } = await createQuotationRequest(requestFor([sinPrecio.id]));

    expect(quotation.subtotalCents).toBe(0);
  });
});

describe("createQuotationRequest — validaciones", () => {
  it("rechaza productos inexistentes", async () => {
    const error = await createQuotationRequest(
      requestFor(["clx0000000000000000000000"]),
    ).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("PRODUCT_UNAVAILABLE");
  });

  it("rechaza productos desactivados", async () => {
    const inactivo = await createProduct({ categoryId: category.id, isActive: false });

    const error = await createQuotationRequest(requestFor([inactivo.id])).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("PRODUCT_UNAVAILABLE");
  });

  it("no persiste nada si una línea es inválida", async () => {
    const valido = await createProduct({ categoryId: category.id });

    await expect(
      createQuotationRequest(requestFor([valido.id, "clx0000000000000000000000"])),
    ).rejects.toThrow(DomainError);

    expect(await prisma.quotation.count()).toBe(0);
    expect(await prisma.quotationItem.count()).toBe(0);
  });

  it("rechaza una solicitud sin líneas", async () => {
    await expect(createQuotationRequest({ ...requestFor([]), items: [] })).rejects.toThrow();

    expect(await prisma.quotation.count()).toBe(0);
  });
});

describe("createQuotationRequest — clientes", () => {
  it("crea el cliente como prospecto con origen web", async () => {
    const product = await createProduct({ categoryId: category.id });
    const { customer } = await createQuotationRequest(requestFor([product.id]));

    expect(customer.status).toBe("PROSPECT");
    expect(customer.source).toBe("WEBSITE");
    expect(customer.email).toBe("cliente@example.com");
    expect(customer.destinationCity).toBe("La Habana");
  });

  it("reutiliza el cliente existente cuando repite email", async () => {
    const product = await createProduct({ categoryId: category.id });

    const first = await createQuotationRequest(requestFor([product.id]));
    const second = await createQuotationRequest(
      requestFor([product.id], { customerName: "Nombre Actualizado" }),
    );

    expect(second.customer.id).toBe(first.customer.id);
    expect(await prisma.customer.count()).toBe(1);
    expect(await prisma.quotation.count()).toBe(2);
  });

  it("actualiza el nombre del cliente existente", async () => {
    const product = await createProduct({ categoryId: category.id });

    await createQuotationRequest(requestFor([product.id]));
    const { customer } = await createQuotationRequest(
      requestFor([product.id], { customerName: "Nombre Nuevo" }),
    );

    expect(customer.name).toBe("Nombre Nuevo");
  });
});

describe("updateQuotation — transiciones", () => {
  let quotationId: string;

  beforeEach(async () => {
    const product = await createProduct({ categoryId: category.id });
    const { quotation } = await createQuotationRequest(requestFor([product.id]));
    quotationId = quotation.id;
  });

  it("avanza RECEIVED → UNDER_REVIEW y registra el evento", async () => {
    const updated = await updateQuotation({
      quotationId,
      user: salesUser,
      status: "UNDER_REVIEW",
      note: "Revisando disponibilidad.",
    });

    expect(updated.status).toBe("UNDER_REVIEW");
    expect(updated.version).toBe(2);

    const event = await prisma.quotationEvent.findFirst({
      where: { quotationId, toStatus: "UNDER_REVIEW" },
    });
    expect(event).toMatchObject({ fromStatus: "RECEIVED", userId: salesUser.id });
  });

  it("asigna el comercial al emitir la cotización", async () => {
    await updateQuotation({ quotationId, user: salesUser, status: "UNDER_REVIEW" });
    const updated = await updateQuotation({ quotationId, user: salesUser, status: "QUOTED" });

    expect(updated.assignedToId).toBe(salesUser.id);
  });

  it("bloquea transiciones fuera del flujo", async () => {
    const error = await updateQuotation({
      quotationId,
      user: salesUser,
      status: "ACCEPTED",
    }).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("INVALID_TRANSITION");

    const persisted = await prisma.quotation.findUnique({ where: { id: quotationId } });
    expect(persisted?.status).toBe("RECEIVED");
  });

  it("no incrementa la versión si el estado no cambia", async () => {
    const updated = await updateQuotation({
      quotationId,
      user: salesUser,
      internalNotes: "Nota interna.",
    });

    expect(updated.version).toBe(1);
    expect(updated.internalNotes).toBe("Nota interna.");
  });

  it("propaga el error si la cotización no existe", async () => {
    const error = await updateQuotation({
      quotationId: "clx0000000000000000000000",
      user: salesUser,
    }).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("NOT_FOUND");
  });
});

describe("updateQuotation — importes", () => {
  let quotationId: string;
  let itemIds: string[];

  beforeEach(async () => {
    const a = await createProduct({ categoryId: category.id, priceCents: 10_000 });
    const b = await createProduct({ categoryId: category.id, priceCents: 5_000 });
    const { quotation } = await createQuotationRequest({
      ...requestFor([]),
      items: [
        { productId: a.id, quantity: 2 },
        { productId: b.id, quantity: 1 },
      ],
    });
    quotationId = quotation.id;
    itemIds = (
      await prisma.quotationItem.findMany({
        where: { quotationId },
        orderBy: { unitPriceCents: "desc" },
      })
    ).map((i) => i.id);
  });

  it("recalcula la línea cuando el comercial fija un nuevo precio unitario", async () => {
    const updated = await updateQuotation({
      quotationId,
      user: salesUser,
      prices: { [itemIds[0]]: 12_000 },
    });

    // línea A: 2 * 12000 = 24000, línea B: 1 * 5000 = 5000
    expect(updated.subtotalCents).toBe(29_000);
    expect(updated.totalCents).toBe(29_000);

    const item = await prisma.quotationItem.findUnique({ where: { id: itemIds[0] } });
    expect(item?.lineTotalCents).toBe(24_000);
  });

  it("aplica impuesto y flete sobre el subtotal", async () => {
    const updated = await updateQuotation({
      quotationId,
      user: salesUser,
      taxPercent: 10,
      shippingCents: 7_500,
    });

    // subtotal 25000, impuesto 2500, flete 7500
    expect(updated.subtotalCents).toBe(25_000);
    expect(updated.taxCents).toBe(2_500);
    expect(updated.shippingCents).toBe(7_500);
    expect(updated.totalCents).toBe(35_000);
  });

  it("redondea el impuesto al céntimo más cercano", async () => {
    const updated = await updateQuotation({
      quotationId,
      user: salesUser,
      taxPercent: 7.5,
    });

    // 25000 * 7.5 / 100 = 1875
    expect(updated.taxCents).toBe(1_875);
    expect(updated.totalCents).toBe(26_875);
  });

  it("conserva el impuesto al cambiar solo el estado", async () => {
    const conImpuesto = await updateQuotation({
      quotationId,
      user: salesUser,
      taxPercent: 10,
    });
    expect(conImpuesto.taxCents).toBe(2_500);

    const avanzada = await updateQuotation({
      quotationId,
      user: salesUser,
      status: "UNDER_REVIEW",
    });

    expect(avanzada.status).toBe("UNDER_REVIEW");
    expect(avanzada.taxCents).toBe(2_500);
    expect(avanzada.totalCents).toBe(27_500);
  });

  it("conserva el flete al cambiar solo el estado", async () => {
    await updateQuotation({ quotationId, user: salesUser, shippingCents: 9_900 });
    const avanzada = await updateQuotation({
      quotationId,
      user: salesUser,
      status: "UNDER_REVIEW",
    });

    expect(avanzada.shippingCents).toBe(9_900);
    expect(avanzada.totalCents).toBe(34_900);
  });
});

describe("convertQuotationToOrder", () => {
  it("crea el pedido confirmado y marca la cotización como convertida", async () => {
    const products = await createProduct({ categoryId: category.id, priceCents: 4_000 });
    const { quotation } = await createQuotationRequest({
      ...requestFor([]),
      items: [{ productId: products.id, quantity: 3 }],
    });

    const item = await prisma.quotationItem.findFirstOrThrow({
      where: { quotationId: quotation.id },
    });
    const prices = { [item.id]: 4_000 };

    await updateQuotation({ quotationId: quotation.id, user: salesUser, prices });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "UNDER_REVIEW" });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "QUOTED" });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "ACCEPTED" });

    const order = await convertQuotationToOrder({
      quotationId: quotation.id,
      userId: salesUser.id,
    });

    expect(order.reference).toMatch(/^PED-/);
    expect(order.status).toBe("CONFIRMED");
    expect(order.totalCents).toBe(12_000);
    expect(order.confirmedAt).not.toBeNull();

    const converted = await prisma.quotation.findUnique({ where: { id: quotation.id } });
    expect(converted?.status).toBe("CONVERTED");

    const orderItems = await prisma.orderItem.findMany({ where: { orderId: order.id } });
    expect(orderItems).toHaveLength(1);
    expect(orderItems[0]).toMatchObject({ quantity: 3, unitPriceCents: 4_000 });

    const event = await prisma.quotationEvent.findFirst({
      where: { quotationId: quotation.id, toStatus: "CONVERTED" },
    });
    expect(event?.note).toContain(order.reference);
  });

  it("marca al cliente como activo tras la conversión", async () => {
    const product = await createProduct({ categoryId: category.id, priceCents: 1_000 });
    const { quotation, customer } = await createQuotationRequest(requestFor([product.id]));

    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "UNDER_REVIEW" });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "QUOTED" });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "ACCEPTED" });
    await convertQuotationToOrder({ quotationId: quotation.id, userId: salesUser.id });

    const updatedCustomer = await prisma.customer.findUnique({ where: { id: customer.id } });
    expect(updatedCustomer?.status).toBe("ACTIVE");
  });

  it("rechaza convertir una cotización no aceptada", async () => {
    const product = await createProduct({ categoryId: category.id });
    const { quotation } = await createQuotationRequest(requestFor([product.id]));

    const error = await convertQuotationToOrder({
      quotationId: quotation.id,
      userId: salesUser.id,
    }).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("INVALID_STATE");
    expect(await prisma.order.count()).toBe(0);
  });

  it("impide convertir dos veces la misma cotización", async () => {
    const product = await createProduct({ categoryId: category.id, priceCents: 1_000 });
    const { quotation } = await createQuotationRequest(requestFor([product.id]));

    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "UNDER_REVIEW" });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "QUOTED" });
    await updateQuotation({ quotationId: quotation.id, user: salesUser, status: "ACCEPTED" });

    await convertQuotationToOrder({ quotationId: quotation.id, userId: salesUser.id });

    const error = await convertQuotationToOrder({
      quotationId: quotation.id,
      userId: salesUser.id,
    }).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("INVALID_STATE");
    expect(await prisma.order.count()).toBe(1);
  });

  it("propaga NOT_FOUND si la cotización no existe", async () => {
    const error = await convertQuotationToOrder({
      quotationId: "clx0000000000000000000000",
      userId: salesUser.id,
    }).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("NOT_FOUND");
  });
});
