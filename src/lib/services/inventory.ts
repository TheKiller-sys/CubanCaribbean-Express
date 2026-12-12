import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { DomainError } from "./quotations";
import type { MovementType } from "@/lib/db/schema";

const SIGN: Record<MovementType, number> = {
  RECEIPT: 1, ISSUE: -1, ADJUSTMENT: 1, LOSS: -1, RESERVATION: 0, RELEASE: 0,
};

export type AdjustStockInput = {
  productId: string; warehouseId: string; type: MovementType; quantity: number;
  notes?: string; lotCode?: string; expiresAt?: Date; userId: string;
  referenceType?: string; referenceId?: string;
};

export async function adjustStock(input: AdjustStockInput) {
  if (input.quantity <= 0) throw new DomainError("La cantidad debe ser mayor que cero.", "INVALID_QTY");

  const result = db.transaction((tx) => {
    const [existing] = tx.select().from(schema.inventoryItems)
      .where(and(eq(schema.inventoryItems.productId, input.productId), eq(schema.inventoryItems.warehouseId, input.warehouseId)))
      .all();

    let itemId = existing?.id;
    if (!itemId) {
      itemId = (tx.insert(schema.inventoryItems).values({ productId: input.productId, warehouseId: input.warehouseId }).returning().get()).id;
    }

    const prev = existing?.onHand ?? 0;
    const reserved = existing?.reserved ?? 0;
    const delta = SIGN[input.type] * input.quantity;
    let newBalance = input.type === "ADJUSTMENT" ? input.quantity : prev + delta;
    if (newBalance < 0) throw new DomainError(`Stock insuficiente. Disponible: ${prev}, solicitado: ${Math.abs(delta)}.`, "INSUFFICIENT_STOCK");

    if (input.type === "RESERVATION") {
      if (prev - reserved < input.quantity) throw new DomainError("No hay unidades libres suficientes para reservar.", "INSUFFICIENT_FREE");
      tx.update(schema.inventoryItems).set({ reserved: reserved + input.quantity }).where(eq(schema.inventoryItems.id, itemId)).run();
    } else if (input.type === "RELEASE") {
      tx.update(schema.inventoryItems).set({ reserved: Math.max(0, reserved - input.quantity) }).where(eq(schema.inventoryItems.id, itemId)).run();
    } else {
      tx.update(schema.inventoryItems).set({ onHand: newBalance }).where(eq(schema.inventoryItems.id, itemId)).run();
    }

    if (input.lotCode) {
      const [lot] = tx.select().from(schema.lots).where(and(
        eq(schema.lots.productId, input.productId),
        eq(schema.lots.warehouseId, input.warehouseId),
        eq(schema.lots.code, input.lotCode),
      )).all();
      if (lot) tx.update(schema.lots).set({ quantity: lot.quantity + delta }).where(eq(schema.lots.id, lot.id)).run();
      else if (delta > 0) tx.insert(schema.lots).values({ productId: input.productId, warehouseId: input.warehouseId, code: input.lotCode, quantity: delta, expiresAt: input.expiresAt ?? null }).run();
    }

    const movement = tx.insert(schema.inventoryMovements).values({
      productId: input.productId, warehouseId: input.warehouseId, type: input.type,
      quantity: input.quantity, previousBalance: prev, newBalance,
      referenceType: input.referenceType, referenceId: input.referenceId,
      notes: input.notes, lotCode: input.lotCode, userId: input.userId,
    }).returning().get();

    const totalRow = tx.select({ s: sql<number>`coalesce(sum(${schema.inventoryItems.onHand}), 0)` })
      .from(schema.inventoryItems).where(eq(schema.inventoryItems.productId, input.productId)).get();
    const total = totalRow?.s ?? 0;
    const availability = total <= 0 ? "ON_ORDER" : total <= 10 ? "LOW_STOCK" : "IN_STOCK";
    tx.update(schema.products).set({ availability }).where(eq(schema.products.id, input.productId)).run();
    return { movement, newBalance, availability };
  });
  return result;
}

export async function getInventoryOverview(params: { q?: string; page?: number; perPage?: number }) {
  const page = Math.max(params.page ?? 1, 1);
  const perPage = Math.min(params.perPage ?? 20, 100);
  const rows = await db.select().from(schema.products).where(eq(schema.products.isActive, true)).limit(perPage).offset((page - 1) * perPage);
  const items = await Promise.all(rows.map(async (p) => ({
    ...p,
    inventory: await db.select().from(schema.inventoryItems).where(eq(schema.inventoryItems.productId, p.id)),
  })));
  return { items, total: items.length, page, perPage, totalPages: 1 };
}

export async function getWarehouses() {
  return db.select().from(schema.warehouses).where(eq(schema.warehouses.isActive, true));
}

export async function getRecentMovements(limit = 12) {
  const rows = await db.select({
    m: schema.inventoryMovements,
    productName: schema.products.name,
    userName: schema.users.name,
  }).from(schema.inventoryMovements)
    .leftJoin(schema.products, eq(schema.inventoryMovements.productId, schema.products.id))
    .leftJoin(schema.users, eq(schema.inventoryMovements.userId, schema.users.id))
    .orderBy(desc(schema.inventoryMovements.createdAt))
    .limit(limit);
  return rows.map((r) => ({ ...r.m, product: { name: r.productName ?? "—" }, user: r.userName ? { name: r.userName } : null }));
}

export async function getStockAlerts() {
  const all = await db.select().from(schema.inventoryItems);
  const lowStock = all.filter((i) => i.onHand - i.reserved <= i.reorderPoint).map((i) => ({ ...i, product: { name: "—", sku: "—" }, warehouse: { code: "—" } }));
  const expiring = (await db.select().from(schema.lots).where(sql`${schema.lots.quantity} > 0 AND ${schema.lots.expiresAt} IS NOT NULL`).orderBy(schema.lots.expiresAt).limit(8)).map((l) => ({ ...l, product: { name: "—", sku: "—" }, warehouse: { code: "—" } }));
  return { lowStock, expiring };
}
