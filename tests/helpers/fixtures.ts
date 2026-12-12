import { prisma } from "@/lib/db";

/**
 * Vacía la base de test respetando el orden de las claves foráneas.
 * Se ejecuta antes de cada test para que los casos sean independientes.
 */
export async function resetDatabase() {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.session.deleteMany(),
    prisma.inventoryMovement.deleteMany(),
    prisma.lot.deleteMany(),
    prisma.inventoryItem.deleteMany(),
    prisma.quotationEvent.deleteMany(),
    prisma.quotationItem.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.shipmentOrder.deleteMany(),
    prisma.order.deleteMany(),
    prisma.quotation.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.customerContact.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.productVariant.deleteMany(),
    prisma.product.deleteMany(),
    prisma.brand.deleteMany(),
    prisma.category.deleteMany(),
    prisma.warehouse.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

let counter = 0;
const nextId = () => (++counter).toString(36).padStart(4, "0");

export async function createWarehouse(overrides: Partial<{ code: string; name: string; city: string }> = {}) {
  const id = nextId();
  return prisma.warehouse.create({
    data: {
      code: overrides.code ?? `WH-${id}`,
      name: overrides.name ?? `Almacén ${id}`,
      city: overrides.city ?? "La Habana",
    },
  });
}

export async function createCategory(overrides: Partial<{ name: string; division: "APPLIANCE" | "FOOD" }> = {}) {
  const id = nextId();
  return prisma.category.create({
    data: {
      slug: `categoria-${id}`,
      name: overrides.name ?? `Categoría ${id}`,
      division: overrides.division ?? "APPLIANCE",
    },
  });
}

export async function createProduct(
  options: {
    categoryId: string;
    division?: "APPLIANCE" | "FOOD";
    priceCents?: number | null;
    isQuoteOnly?: boolean;
    isActive?: boolean;
    name?: string;
  },
) {
  const id = nextId();
  return prisma.product.create({
    data: {
      sku: `SKU-${id}`,
      slug: `producto-${id}`,
      name: options.name ?? `Producto ${id}`,
      division: options.division ?? "APPLIANCE",
      categoryId: options.categoryId,
      shortDescription: "Descripción corta de prueba para el producto.",
      description: "Descripción larga de prueba suficientemente extensa para el modelo.",
      priceCents: options.priceCents === undefined ? 12_999 : options.priceCents,
      isQuoteOnly: options.isQuoteOnly ?? false,
      isActive: options.isActive ?? true,
    },
  });
}

export async function createUser(overrides: Partial<{ email: string; name: string; role: "ADMIN" | "SALES" | "WAREHOUSE" }> = {}) {
  const id = nextId();
  return prisma.user.create({
    data: {
      email: overrides.email ?? `user-${id}@test.example`,
      name: overrides.name ?? `Usuario ${id}`,
      passwordHash: "no-usado-en-tests",
      role: overrides.role ?? "ADMIN",
    },
  });
}

export async function getStock(productId: string, warehouseId: string) {
  const item = await prisma.inventoryItem.findUnique({
    where: { productId_warehouseId: { productId, warehouseId } },
  });
  return { onHand: item?.onHand ?? 0, reserved: item?.reserved ?? 0 };
}
