"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { requirePermission, requestContext, requireUser } from "@/lib/auth/session";
import { adjustStock } from "@/lib/services/inventory";
import {
  convertQuotationToOrder,
  updateQuotation,
  DomainError,
} from "@/lib/services/quotations";
import { slugify } from "@/lib/utils";
import type { QuotationStatus } from "@prisma/client";

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string> };

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function optional(formData: FormData, key: string) {
  const value = field(formData, key);
  return value.length > 0 ? value : undefined;
}

function numberOrUndefined(formData: FormData, key: string) {
  const value = field(formData, key);
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

async function ctx() {
  const user = await requireUser();
  const context = await requestContext();
  return { user, context };
}

// ---------------------------------------------------------------- COTIZACIONES

export async function updateQuotationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission("quotations:write");
  const { context } = await ctx();
  const quotationId = field(formData, "quotationId");
  const status = optional(formData, "status") as QuotationStatus | undefined;

  const prices: Record<string, number> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("price_") && typeof value === "string" && value.trim() !== "") {
      const cents = Math.round(Number(value) * 100);
      if (Number.isFinite(cents) && cents >= 0) prices[key.replace("price_", "")] = cents;
    }
  }

  const taxPercent = numberOrUndefined(formData, "taxPercent");
  const shippingCents = numberOrUndefined(formData, "shipping")
    ? Math.round(Number(field(formData, "shipping")) * 100)
    : undefined;

  try {
    await updateQuotation({
      quotationId,
      user: { id: user.id, email: user.email },
      status,
      internalNotes: optional(formData, "internalNotes"),
      validUntil: optional(formData, "validUntil"),
      taxPercent,
      shippingCents,
      currency: optional(formData, "currency"),
      prices: Object.keys(prices).length > 0 ? prices : undefined,
      note: optional(formData, "note"),
    });

    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "quotation.update",
      entity: "Quotation",
      entityId: quotationId,
      metadata: { status: status ?? null },
      ip: context.ip,
      userAgent: context.userAgent,
    });

    revalidatePath(`/admin/cotizaciones/${quotationId}`);
    revalidatePath("/admin/cotizaciones");
    revalidatePath("/admin");
    return { ok: true, message: "Cotización actualizada." };
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, message: error.message };
    return { ok: false, message: "No se pudo actualizar la cotización." };
  }
}

export async function convertQuotationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission("orders:write");
  const quotationId = field(formData, "quotationId");

  try {
    const order = await convertQuotationToOrder({ quotationId, userId: user.id });
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "order.create_from_quotation",
      entity: "Order",
      entityId: order.id,
      metadata: { reference: order.reference, quotationId },
    });
    revalidatePath(`/admin/cotizaciones/${quotationId}`);
    revalidatePath("/admin/pedidos");
    return { ok: true, message: `Pedido ${order.reference} creado.` };
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, message: error.message };
    return { ok: false, message: "No se pudo crear el pedido." };
  }
}

// ---------------------------------------------------------------- INVENTARIO

export async function adjustStockAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission("inventory:write");
  const productId = field(formData, "productId");
  const warehouseId = field(formData, "warehouseId");
  const type = field(formData, "type") as
    | "RECEIPT"
    | "ISSUE"
    | "ADJUSTMENT"
    | "LOSS"
    | "RESERVATION"
    | "RELEASE";
  const quantity = Number(field(formData, "quantity"));

  if (!productId || !warehouseId || !Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, message: "Producto, almacén y cantidad son obligatorios." };
  }

  try {
    const result = await adjustStock({
      productId,
      warehouseId,
      type,
      quantity,
      notes: optional(formData, "notes"),
      lotCode: optional(formData, "lotCode"),
      expiresAt: optional(formData, "expiresAt") ? new Date(field(formData, "expiresAt")) : undefined,
      userId: user.id,
    });

    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: `inventory.${type.toLowerCase()}`,
      entity: "InventoryMovement",
      entityId: result.movement.id,
      metadata: { productId, quantity, newBalance: result.newBalance },
    });

    revalidatePath("/admin/inventario");
    revalidatePath("/admin");
    return { ok: true, message: `Movimiento registrado. Nuevo saldo: ${result.newBalance}.` };
  } catch (error) {
    if (error instanceof DomainError) return { ok: false, message: error.message };
    return { ok: false, message: "No se pudo registrar el movimiento." };
  }
}

// ---------------------------------------------------------------- CATALOGO

export async function saveProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission("catalog:write");
  const id = optional(formData, "id");
  const name = field(formData, "name");
  const sku = field(formData, "sku");

  if (!name || !sku) return { ok: false, message: "Nombre y SKU son obligatorios." };

  const categoryId = field(formData, "categoryId");
  const brandId = optional(formData, "brandId");

  if (!categoryId) return { ok: false, message: "Selecciona una categoría." };

  const data = {
    sku,
    slug: optional(formData, "slug") ?? slugify(name),
    name,
    division: (field(formData, "division") || "APPLIANCE") as "APPLIANCE" | "FOOD",
    categoryId,
    brandId: brandId ?? null,
    model: optional(formData, "model"),
    shortDescription: field(formData, "shortDescription") || name,
    description: field(formData, "description") || name,
    priceCents: numberOrUndefined(formData, "price") !== undefined
      ? Math.round(Number(field(formData, "price")) * 100)
      : null,
    currency: field(formData, "currency") || "USD",
    isQuoteOnly: formData.get("isQuoteOnly") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    isActive: formData.get("isActive") === "on",
    availability: (field(formData, "availability") || "ON_ORDER") as
      | "IN_STOCK"
      | "LOW_STOCK"
      | "IN_TRANSIT"
      | "ON_ORDER"
      | "DISCONTINUED",
    voltage: optional(formData, "voltage"),
    frequency: optional(formData, "frequency"),
    warrantyMonths: numberOrUndefined(formData, "warrantyMonths"),
    originCountry: optional(formData, "originCountry"),
    storageConditions: optional(formData, "storageConditions"),
    shelfLifeDays: numberOrUndefined(formData, "shelfLifeDays"),
    unitsPerCase: numberOrUndefined(formData, "unitsPerCase"),
    netWeightGrams: numberOrUndefined(formData, "netWeightGrams"),
  };

  let savedId = id;

  try {
    if (id) {
      await prisma.product.update({ where: { id }, data });
    } else {
      const created = await prisma.product.create({ data });
      savedId = created.id;
      const warehouse = await prisma.warehouse.findFirst({ select: { id: true } });
      if (warehouse) {
        await prisma.inventoryItem.create({
          data: { productId: created.id, warehouseId: warehouse.id },
        });
      }
    }

    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: id ? "catalog.update" : "catalog.create",
      entity: "Product",
      entityId: id ?? sku,
      metadata: { sku, name },
    });

    revalidatePath("/admin/catalogo");
    revalidatePath("/catalogo");
    revalidatePath(`/productos/${data.slug}`);
  } catch (error) {
    console.error("[saveProduct]", error);
    return { ok: false, message: "No se pudo guardar. Verifica que el SKU y el slug no estén duplicados." };
  }

  // Tras crear, se abre la ficha del producto para poder subir sus imágenes.
  redirect(`/admin/catalogo/${savedId}?notice=${id ? "updated" : "created"}`);
}

export async function deleteProductAction(formData: FormData) {
  const user = await requirePermission("catalog:write");
  const id = field(formData, "id");
  if (!id) redirect("/admin/catalogo?notice=notfound");

  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, name: true, sku: true },
  });
  if (!product) redirect("/admin/catalogo?notice=notfound");

  const [quoteItems, orderItems] = await Promise.all([
    prisma.quotationItem.count({ where: { productId: product.id } }),
    prisma.orderItem.count({ where: { productId: product.id } }),
  ]);
  const references = quoteItems + orderItems;

  if (references > 0) {
    // Borrar en duro rompería el historial comercial. Se archiva en su lugar.
    await prisma.product.update({ where: { id: product.id }, data: { isActive: false } });
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "catalog.archive",
      entity: "Product",
      entityId: product.id,
      metadata: { sku: product.sku, references },
    });
    revalidatePath("/admin/catalogo");
    revalidatePath("/catalogo");
    redirect(`/admin/catalogo?notice=archived&n=${references}`);
  }

  try {
    await prisma.product.delete({ where: { id: product.id } });
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "catalog.delete",
      entity: "Product",
      entityId: product.id,
      metadata: { sku: product.sku, name: product.name },
    });
    revalidatePath("/admin/catalogo");
    revalidatePath("/catalogo");
    redirect("/admin/catalogo?notice=deleted");
  } catch (error) {
    console.error("[deleteProduct]", error);
    await prisma.product.update({ where: { id: product.id }, data: { isActive: false } });
    revalidatePath("/admin/catalogo");
    redirect("/admin/catalogo?notice=archived&n=0");
  }
}

// ---------------------------------------------------------------- CATEGORIAS

function divisionOrDefault(value: string): "APPLIANCE" | "FOOD" {
  return value === "FOOD" ? "FOOD" : "APPLIANCE";
}

export async function saveCategoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission("catalog:write");
  const id = optional(formData, "id");
  const name = field(formData, "name");
  if (!name) return { ok: false, message: "El nombre es obligatorio." };

  const data = {
    name,
    slug: optional(formData, "slug") ?? slugify(name),
    division: divisionOrDefault(field(formData, "division")),
    description: optional(formData, "description"),
    sortOrder: numberOrUndefined(formData, "sortOrder") ?? 0,
    isActive: formData.get("isActive") === "on",
  };

  try {
    if (id) {
      await prisma.category.update({ where: { id }, data });
    } else {
      await prisma.category.create({ data });
    }
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: id ? "category.update" : "category.create",
      entity: "Category",
      entityId: id ?? data.slug,
      metadata: { name: data.name, division: data.division },
    });
    revalidatePath("/admin/categorias");
    revalidatePath("/admin/catalogo");
    revalidatePath("/catalogo");
  } catch (error) {
    console.error("[saveCategory]", error);
    return {
      ok: false,
      message: "No se pudo guardar. Verifica que el slug no esté duplicado.",
    };
  }

  redirect(`/admin/categorias?notice=${id ? "updated" : "created"}`);
}

export async function deleteCategoryAction(formData: FormData) {
  const user = await requirePermission("catalog:write");
  const id = field(formData, "id");
  if (!id) redirect("/admin/categorias?notice=notfound");

  const category = await prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, _count: { select: { products: true } } },
  });
  if (!category) redirect("/admin/categorias?notice=notfound");

  if (category._count.products > 0) {
    redirect(`/admin/categorias?notice=in-use&n=${category._count.products}`);
  }

  try {
    await prisma.category.delete({ where: { id: category.id } });
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "category.delete",
      entity: "Category",
      entityId: category.id,
      metadata: { name: category.name, slug: category.slug },
    });
    revalidatePath("/admin/categorias");
    revalidatePath("/catalogo");
    redirect("/admin/categorias?notice=deleted");
  } catch (error) {
    console.error("[deleteCategory]", error);
    redirect("/admin/categorias?notice=failed");
  }
}

export async function toggleCategoryAction(formData: FormData) {
  const user = await requirePermission("catalog:write");
  const id = field(formData, "id");
  const category = await prisma.category.findUnique({
    where: { id },
    select: { isActive: true, name: true },
  });
  if (!category) return;

  await prisma.category.update({ where: { id }, data: { isActive: !category.isActive } });
  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: category.isActive ? "category.deactivate" : "category.activate",
    entity: "Category",
    entityId: id,
    metadata: { name: category.name },
  });
  revalidatePath("/admin/categorias");
  revalidatePath("/catalogo");
}

// ---------------------------------------------------------------- MARCAS

export async function saveBrandAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requirePermission("catalog:write");
  const id = optional(formData, "id");
  const name = field(formData, "name");
  if (!name) return { ok: false, message: "El nombre es obligatorio." };

  const data = {
    name,
    slug: optional(formData, "slug") ?? slugify(name),
    country: optional(formData, "country"),
    description: optional(formData, "description"),
    logoUrl: optional(formData, "logoUrl"),
    isActive: formData.get("isActive") === "on",
  };

  try {
    if (id) {
      await prisma.brand.update({ where: { id }, data });
    } else {
      await prisma.brand.create({ data });
    }
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: id ? "brand.update" : "brand.create",
      entity: "Brand",
      entityId: id ?? data.slug,
      metadata: { name: data.name },
    });
    revalidatePath("/admin/marcas");
    revalidatePath("/admin/catalogo");
    revalidatePath("/catalogo");
  } catch (error) {
    console.error("[saveBrand]", error);
    return {
      ok: false,
      message: "No se pudo guardar. Verifica que el slug no esté duplicado.",
    };
  }

  redirect(`/admin/marcas?notice=${id ? "updated" : "created"}`);
}

export async function deleteBrandAction(formData: FormData) {
  const user = await requirePermission("catalog:write");
  const id = field(formData, "id");
  if (!id) redirect("/admin/marcas?notice=notfound");

  const brand = await prisma.brand.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, _count: { select: { products: true } } },
  });
  if (!brand) redirect("/admin/marcas?notice=notfound");

  if (brand._count.products > 0) {
    redirect(`/admin/marcas?notice=in-use&n=${brand._count.products}`);
  }

  try {
    await prisma.brand.delete({ where: { id: brand.id } });
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "brand.delete",
      entity: "Brand",
      entityId: brand.id,
      metadata: { name: brand.name, slug: brand.slug },
    });
    revalidatePath("/admin/marcas");
    revalidatePath("/catalogo");
    redirect("/admin/marcas?notice=deleted");
  } catch (error) {
    console.error("[deleteBrand]", error);
    redirect("/admin/marcas?notice=failed");
  }
}

export async function toggleBrandAction(formData: FormData) {
  const user = await requirePermission("catalog:write");
  const id = field(formData, "id");
  const brand = await prisma.brand.findUnique({
    where: { id },
    select: { isActive: true, name: true },
  });
  if (!brand) return;

  await prisma.brand.update({ where: { id }, data: { isActive: !brand.isActive } });
  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: brand.isActive ? "brand.deactivate" : "brand.activate",
    entity: "Brand",
    entityId: id,
    metadata: { name: brand.name },
  });
  revalidatePath("/admin/marcas");
  revalidatePath("/catalogo");
}

export async function toggleProductAction(formData: FormData) {
  const user = await requirePermission("catalog:write");
  const id = field(formData, "id");
  const product = await prisma.product.findUnique({ where: { id }, select: { isActive: true } });
  if (!product) return;

  await prisma.product.update({ where: { id }, data: { isActive: !product.isActive } });
  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: product.isActive ? "catalog.deactivate" : "catalog.activate",
    entity: "Product",
    entityId: id,
  });
  revalidatePath("/admin/catalogo");
  revalidatePath("/catalogo");
}

// ---------------------------------------------------------------- USUARIOS

export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requirePermission("users:manage");
  const email = field(formData, "email").toLowerCase();
  const name = field(formData, "name");
  const password = field(formData, "password");
  const role = field(formData, "role") as
    | "SUPER_ADMIN"
    | "ADMIN"
    | "SALES"
    | "WAREHOUSE"
    | "LOGISTICS"
    | "EDITOR"
    | "VIEWER";

  if (!email || !name || password.length < 10) {
    return { ok: false, message: "Nombre, correo y contraseña de al menos 10 caracteres." };
  }

  try {
    const created = await prisma.user.create({
      data: { email, name, role, passwordHash: await hashPassword(password) },
    });
    await audit({
      userId: admin.id,
      actorEmail: admin.email,
      action: "user.create",
      entity: "User",
      entityId: created.id,
      metadata: { email, role },
    });
    revalidatePath("/admin/usuarios");
    return { ok: true, message: "Usuario creado." };
  } catch {
    return { ok: false, message: "El correo ya existe o los datos son inválidos." };
  }
}

// ---------------------------------------------------------------- SESION

export async function signOutAction() {
  const { destroySession } = await import("@/lib/auth/session");
  await destroySession();
  const h = await headers();
  await audit({
    action: "auth.logout",
    entity: "Session",
    metadata: { ua: h.get("user-agent")?.slice(0, 120) ?? null },
  });
  redirect("/admin/login");
}
