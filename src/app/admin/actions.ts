"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, and, count } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { requirePermission, requireUser, requestContext } from "@/lib/auth/session";
import { adjustStock } from "@/lib/services/inventory";
import { convertQuotationToOrder, updateQuotation, DomainError } from "@/lib/services/quotations";
import { slugify } from "@/lib/utils";
import type { QuotationStatus } from "@/lib/db/schema";

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string> };

const f = (fd: FormData, k: string) => { const v = fd.get(k); return typeof v === "string" ? v.trim() : ""; };
const opt = (fd: FormData, k: string) => { const v = f(fd, k); return v.length ? v : undefined; };
const num = (fd: FormData, k: string) => { const v = f(fd, k); if (!v) return undefined; const n = Number(v); return Number.isFinite(n) ? n : undefined; };

async function ctx() {
  const user = await requireUser();
  const c = await requestContext();
  return { user, c };
}

export async function updateQuotationAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("quotations:write");
  const { c } = await ctx();
  const id = f(fd, "quotationId");
  const status = opt(fd, "status") as QuotationStatus | undefined;
  const prices: Record<string, number> = {};
  for (const [k, v] of fd.entries()) if (k.startsWith("price_") && typeof v === "string" && v.trim()) {
    const cents = Math.round(Number(v) * 100); if (Number.isFinite(cents) && cents >= 0) prices[k.replace("price_", "")] = cents;
  }
  try {
    await updateQuotation({
      quotationId: id, user: { id: user.id, email: user.email },
      status, internalNotes: opt(fd, "internalNotes"),
      validUntil: opt(fd, "validUntil"), taxPercent: num(fd, "taxPercent"),
      shippingCents: num(fd, "shipping") !== undefined ? Math.round(Number(f(fd, "shipping")) * 100) : undefined,
      currency: opt(fd, "currency"),
      prices: Object.keys(prices).length ? prices : undefined, note: opt(fd, "note"),
    });
    await audit({ userId: user.id, actorEmail: user.email, action: "quotation.update", entity: "Quotation", entityId: id, metadata: { status: status ?? null }, ip: c.ip, userAgent: c.userAgent });
    revalidatePath(`/admin/cotizaciones/${id}`); revalidatePath("/admin/cotizaciones"); revalidatePath("/admin");
    return { ok: true, message: "Cotización actualizada." };
  } catch (e) { if (e instanceof DomainError) return { ok: false, message: e.message }; return { ok: false, message: "No se pudo actualizar." }; }
}

export async function convertQuotationAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("orders:write");
  const id = f(fd, "quotationId");
  try {
    const order = await convertQuotationToOrder({ quotationId: id, userId: user.id });
    await audit({ userId: user.id, actorEmail: user.email, action: "order.create_from_quotation", entity: "Order", entityId: order.id, metadata: { reference: order.reference, quotationId: id } });
    revalidatePath(`/admin/cotizaciones/${id}`); revalidatePath("/admin/pedidos");
    return { ok: true, message: `Pedido ${order.reference} creado.` };
  } catch (e) { if (e instanceof DomainError) return { ok: false, message: e.message }; return { ok: false, message: "No se pudo crear el pedido." }; }
}

export async function adjustStockAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("inventory:write");
  const productId = f(fd, "productId"), warehouseId = f(fd, "warehouseId");
  const type = f(fd, "type") as "RECEIPT" | "ISSUE" | "ADJUSTMENT" | "LOSS" | "RESERVATION" | "RELEASE";
  const qty = Number(f(fd, "quantity"));
  if (!productId || !warehouseId || !Number.isFinite(qty) || qty <= 0) return { ok: false, message: "Producto, almacén y cantidad son obligatorios." };
  try {
    const r = await adjustStock({ productId, warehouseId, type, quantity: qty, notes: opt(fd, "notes"), lotCode: opt(fd, "lotCode"), expiresAt: opt(fd, "expiresAt") ? new Date(f(fd, "expiresAt")) : undefined, userId: user.id });
    await audit({ userId: user.id, actorEmail: user.email, action: `inventory.${type.toLowerCase()}`, entity: "InventoryMovement", entityId: r.movement.id, metadata: { productId, quantity: qty, newBalance: r.newBalance } });
    revalidatePath("/admin/inventario"); revalidatePath("/admin");
    return { ok: true, message: `Movimiento registrado. Nuevo saldo: ${r.newBalance}.` };
  } catch (e) { if (e instanceof DomainError) return { ok: false, message: e.message }; return { ok: false, message: "No se pudo registrar." }; }
}

export async function saveProductAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("catalog:write");
  const id = opt(fd, "id");
  const name = f(fd, "name"), sku = f(fd, "sku"), categoryId = f(fd, "categoryId");
  if (!name || !sku) return { ok: false, message: "Nombre y SKU son obligatorios." };
  if (!categoryId) return { ok: false, message: "Selecciona una categoría." };
  const data = {
    sku, slug: opt(fd, "slug") ?? slugify(name), name,
    division: (f(fd, "division") || "APPLIANCE") as "APPLIANCE" | "FOOD",
    categoryId, brandId: opt(fd, "brandId") ?? null,
    model: opt(fd, "model"),
    shortDescription: f(fd, "shortDescription") || name,
    description: f(fd, "description") || name,
    priceCents: num(fd, "price") !== undefined ? Math.round(Number(f(fd, "price")) * 100) : null,
    currency: f(fd, "currency") || "USD",
    isQuoteOnly: fd.get("isQuoteOnly") === "on",
    isFeatured: fd.get("isFeatured") === "on",
    isActive: fd.get("isActive") === "on",
    availability: (f(fd, "availability") || "ON_ORDER") as "IN_STOCK" | "LOW_STOCK" | "IN_TRANSIT" | "ON_ORDER" | "DISCONTINUED",
    voltage: opt(fd, "voltage"), frequency: opt(fd, "frequency"),
    warrantyMonths: num(fd, "warrantyMonths"), originCountry: opt(fd, "originCountry"),
    storageConditions: opt(fd, "storageConditions"), shelfLifeDays: num(fd, "shelfLifeDays"),
    unitsPerCase: num(fd, "unitsPerCase"), netWeightGrams: num(fd, "netWeightGrams"),
  };
  let savedId = id;
  try {
    if (id) await db.update(schema.products).set(data).where(eq(schema.products.id, id));
    else {
      const created = (await db.insert(schema.products).values(data).returning())[0];
      savedId = created.id;
      const wh = (await db.select().from(schema.warehouses).limit(1))[0];
      if (wh) await db.insert(schema.inventoryItems).values({ productId: created.id, warehouseId: wh.id });
    }
    await audit({ userId: user.id, actorEmail: user.email, action: id ? "catalog.update" : "catalog.create", entity: "Product", entityId: id ?? sku, metadata: { sku, name } });
    revalidatePath("/admin/catalogo"); revalidatePath("/catalogo"); revalidatePath(`/productos/${data.slug}`);
  } catch (e) { console.error(e); return { ok: false, message: "No se pudo guardar. SKU o slug duplicado." }; }
  redirect(`/admin/catalogo/${savedId}?notice=${id ? "updated" : "created"}`);
}

export async function deleteProductAction(fd: FormData) {
  const user = await requirePermission("catalog:write");
  const id = f(fd, "id");
  if (!id) redirect("/admin/catalogo?notice=notfound");
  const p = (await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1))[0];
  if (!p) redirect("/admin/catalogo?notice=notfound");
  const [qi] = await db.select({ c: count() }).from(schema.quotationItems).where(eq(schema.quotationItems.productId, p.id));
  const [oi] = await db.select({ c: count() }).from(schema.orderItems).where(eq(schema.orderItems.productId, p.id));
  const refs = qi.c + oi.c;
  if (refs > 0) {
    await db.update(schema.products).set({ isActive: false }).where(eq(schema.products.id, p.id));
    await audit({ userId: user.id, actorEmail: user.email, action: "catalog.archive", entity: "Product", entityId: p.id, metadata: { sku: p.sku, refs } });
    redirect(`/admin/catalogo?notice=archived&n=${refs}`);
  }
  await db.delete(schema.products).where(eq(schema.products.id, p.id));
  await audit({ userId: user.id, actorEmail: user.email, action: "catalog.delete", entity: "Product", entityId: p.id, metadata: { sku: p.sku, name: p.name } });
  revalidatePath("/admin/catalogo"); revalidatePath("/catalogo");
  redirect("/admin/catalogo?notice=deleted");
}

export async function saveCategoryAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("catalog:write");
  const id = opt(fd, "id"), name = f(fd, "name");
  if (!name) return { ok: false, message: "El nombre es obligatorio." };
  const data = {
    name, slug: opt(fd, "slug") ?? slugify(name),
    division: (f(fd, "division") === "FOOD" ? "FOOD" : "APPLIANCE") as "APPLIANCE" | "FOOD",
    description: opt(fd, "description"), sortOrder: num(fd, "sortOrder") ?? 0,
    isActive: fd.get("isActive") === "on",
  };
  try {
    if (id) await db.update(schema.categories).set(data).where(eq(schema.categories.id, id));
    else await db.insert(schema.categories).values(data);
    await audit({ userId: user.id, actorEmail: user.email, action: id ? "category.update" : "category.create", entity: "Category", entityId: id ?? data.slug, metadata: { name: data.name } });
    revalidatePath("/admin/categorias"); revalidatePath("/admin/catalogo"); revalidatePath("/catalogo");
  } catch (e) { console.error(e); return { ok: false, message: "Slug duplicado." }; }
  redirect(`/admin/categorias?notice=${id ? "updated" : "created"}`);
}

export async function deleteCategoryAction(fd: FormData) {
  const user = await requirePermission("catalog:write");
  const id = f(fd, "id");
  if (!id) redirect("/admin/categorias?notice=notfound");
  const c = (await db.select().from(schema.categories).where(eq(schema.categories.id, id)).limit(1))[0];
  if (!c) redirect("/admin/categorias?notice=notfound");
  const [cnt] = await db.select({ c: count() }).from(schema.products).where(eq(schema.products.categoryId, c.id));
  if (cnt.c > 0) redirect(`/admin/categorias?notice=in-use&n=${cnt.c}`);
  await db.delete(schema.categories).where(eq(schema.categories.id, c.id));
  await audit({ userId: user.id, actorEmail: user.email, action: "category.delete", entity: "Category", entityId: c.id });
  revalidatePath("/admin/categorias"); revalidatePath("/catalogo");
  redirect("/admin/categorias?notice=deleted");
}

export async function toggleCategoryAction(fd: FormData) {
  const user = await requirePermission("catalog:write");
  const id = f(fd, "id");
  const c = (await db.select().from(schema.categories).where(eq(schema.categories.id, id)).limit(1))[0];
  if (!c) return;
  await db.update(schema.categories).set({ isActive: !c.isActive }).where(eq(schema.categories.id, id));
  await audit({ userId: user.id, actorEmail: user.email, action: c.isActive ? "category.deactivate" : "category.activate", entity: "Category", entityId: id });
  revalidatePath("/admin/categorias"); revalidatePath("/catalogo");
}

export async function saveBrandAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requirePermission("catalog:write");
  const id = opt(fd, "id"), name = f(fd, "name");
  if (!name) return { ok: false, message: "El nombre es obligatorio." };
  const data = {
    name, slug: opt(fd, "slug") ?? slugify(name), country: opt(fd, "country"),
    description: opt(fd, "description"), logoUrl: opt(fd, "logoUrl"),
    isActive: fd.get("isActive") === "on",
  };
  try {
    if (id) await db.update(schema.brands).set(data).where(eq(schema.brands.id, id));
    else await db.insert(schema.brands).values(data);
    await audit({ userId: user.id, actorEmail: user.email, action: id ? "brand.update" : "brand.create", entity: "Brand", entityId: id ?? data.slug, metadata: { name: data.name } });
    revalidatePath("/admin/marcas"); revalidatePath("/admin/catalogo"); revalidatePath("/catalogo");
  } catch (e) { console.error(e); return { ok: false, message: "Slug duplicado." }; }
  redirect(`/admin/marcas?notice=${id ? "updated" : "created"}`);
}

export async function deleteBrandAction(fd: FormData) {
  const user = await requirePermission("catalog:write");
  const id = f(fd, "id");
  if (!id) redirect("/admin/marcas?notice=notfound");
  const b = (await db.select().from(schema.brands).where(eq(schema.brands.id, id)).limit(1))[0];
  if (!b) redirect("/admin/marcas?notice=notfound");
  const [cnt] = await db.select({ c: count() }).from(schema.products).where(eq(schema.products.brandId, b.id));
  if (cnt.c > 0) redirect(`/admin/marcas?notice=in-use&n=${cnt.c}`);
  await db.delete(schema.brands).where(eq(schema.brands.id, b.id));
  await audit({ userId: user.id, actorEmail: user.email, action: "brand.delete", entity: "Brand", entityId: b.id });
  revalidatePath("/admin/marcas"); revalidatePath("/catalogo");
  redirect("/admin/marcas?notice=deleted");
}

export async function toggleBrandAction(fd: FormData) {
  const user = await requirePermission("catalog:write");
  const id = f(fd, "id");
  const b = (await db.select().from(schema.brands).where(eq(schema.brands.id, id)).limit(1))[0];
  if (!b) return;
  await db.update(schema.brands).set({ isActive: !b.isActive }).where(eq(schema.brands.id, id));
  await audit({ userId: user.id, actorEmail: user.email, action: b.isActive ? "brand.deactivate" : "brand.activate", entity: "Brand", entityId: id });
  revalidatePath("/admin/marcas"); revalidatePath("/catalogo");
}

export async function toggleProductAction(fd: FormData) {
  const user = await requirePermission("catalog:write");
  const id = f(fd, "id");
  const p = (await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1))[0];
  if (!p) return;
  await db.update(schema.products).set({ isActive: !p.isActive }).where(eq(schema.products.id, id));
  await audit({ userId: user.id, actorEmail: user.email, action: p.isActive ? "catalog.deactivate" : "catalog.activate", entity: "Product", entityId: id });
  revalidatePath("/admin/catalogo"); revalidatePath("/catalogo");
}

export async function createUserAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requirePermission("users:manage");
  const email = f(fd, "email").toLowerCase(), name = f(fd, "name"), password = f(fd, "password");
  const role = f(fd, "role") as "SUPER_ADMIN" | "ADMIN" | "SALES" | "WAREHOUSE" | "LOGISTICS" | "EDITOR" | "VIEWER";
  if (!email || !name || password.length < 10) return { ok: false, message: "Nombre, correo y contraseña de al menos 10 caracteres." };
  try {
    const created = (await db.insert(schema.users).values({ email, name, role, passwordHash: await hashPassword(password) }).returning())[0];
    await audit({ userId: admin.id, actorEmail: admin.email, action: "user.create", entity: "User", entityId: created.id, metadata: { email, role } });
    revalidatePath("/admin/usuarios");
    return { ok: true, message: "Usuario creado." };
  } catch { return { ok: false, message: "El correo ya existe o los datos son inválidos." }; }
}

export async function signOutAction() {
  const { destroySession } = await import("@/lib/auth/session");
  await destroySession();
  await audit({ action: "auth.logout", entity: "Session" });
  redirect("/admin/login");
}
