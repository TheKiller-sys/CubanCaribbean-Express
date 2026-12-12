import "server-only";

import { prisma } from "@/lib/db";
import { DomainError } from "@/lib/services/quotations";
import type { MovementType } from "@prisma/client";

const SIGN: Record<MovementType, number> = {
  RECEIPT: 1,
  ISSUE: -1,
  ADJUSTMENT: 1,
  LOSS: -1,
  RESERVATION: 0,
  RELEASE: 0,
  TRANSFER_IN: 1,
  TRANSFER_OUT: -1,
};

export type AdjustStockInput = {
  productId: string;
  warehouseId: string;
  type: MovementType;
  quantity: number;
  notes?: string;
  lotCode?: string;
  expiresAt?: Date;
  userId: string;
  referenceType?: string;
  referenceId?: string;
};

/**
 * Movimiento de inventario auditable.
 * Usa transacción + bloqueo de fila (SELECT ... FOR UPDATE) para evitar
 * condiciones de carrera entre recepciones y despachos concurrentes.
 */
export async function adjustStock(input: AdjustStockInput) {
  if (input.quantity <= 0) throw new DomainError("La cantidad debe ser mayor que cero.", "INVALID_QTY");

  return prisma.$transaction(async (tx) => {
    const existing = await tx.$queryRaw<{ id: string; onHand: number; reserved: number }[]>`
      SELECT id, "onHand", reserved
      FROM "InventoryItem"
      WHERE "productId" = ${input.productId} AND "warehouseId" = ${input.warehouseId}
      FOR UPDATE
    `;

    let itemId = existing[0]?.id;
    if (!itemId) {
      const created = await tx.inventoryItem.create({
        data: { productId: input.productId, warehouseId: input.warehouseId },
      });
      itemId = created.id;
    }

    const currentRow = existing[0] ?? { onHand: 0, reserved: 0 };
    const previousBalance = currentRow.onHand;
    const delta = SIGN[input.type] * input.quantity;

    let newBalance = previousBalance + delta;
    if (input.type === "ADJUSTMENT") {
      // En ajuste la cantidad es el valor final observado, no un delta.
      newBalance = input.quantity;
    }

    if (newBalance < 0) {
      throw new DomainError(
        `Stock insuficiente. Disponible: ${previousBalance}, solicitado: ${Math.abs(delta)}.`,
        "INSUFFICIENT_STOCK",
      );
    }

    if (input.type === "RESERVATION") {
      if (currentRow.onHand - currentRow.reserved < input.quantity) {
        throw new DomainError("No hay unidades libres suficientes para reservar.", "INSUFFICIENT_FREE");
      }
      await tx.inventoryItem.update({
        where: { id: itemId },
        data: { reserved: { increment: input.quantity } },
      });
    } else if (input.type === "RELEASE") {
      await tx.inventoryItem.update({
        where: { id: itemId },
        data: { reserved: { decrement: Math.min(input.quantity, currentRow.reserved) } },
      });
    } else {
      await tx.inventoryItem.update({ where: { id: itemId }, data: { onHand: newBalance } });
    }

    if (input.lotCode) {
      const lot = await tx.lot.findUnique({
        where: {
          productId_warehouseId_code: {
            productId: input.productId,
            warehouseId: input.warehouseId,
            code: input.lotCode,
          },
        },
      });
      if (lot) {
        await tx.lot.update({
          where: { id: lot.id },
          data: { quantity: { increment: delta } },
        });
      } else if (delta > 0) {
        await tx.lot.create({
          data: {
            productId: input.productId,
            warehouseId: input.warehouseId,
            code: input.lotCode,
            quantity: delta,
            expiresAt: input.expiresAt ?? null,
          },
        });
      }
    }

    const movement = await tx.inventoryMovement.create({
      data: {
        productId: input.productId,
        warehouseId: input.warehouseId,
        type: input.type,
        quantity: input.quantity,
        previousBalance,
        newBalance,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        notes: input.notes,
        lotCode: input.lotCode,
        userId: input.userId,
      },
    });

    // Sincroniza la disponibilidad visible en el catálogo.
    const totalOnHand = await tx.inventoryItem.aggregate({
      where: { productId: input.productId },
      _sum: { onHand: true },
    });
    const total = totalOnHand._sum.onHand ?? 0;
    const availability = total <= 0 ? "ON_ORDER" : total <= 10 ? "LOW_STOCK" : "IN_STOCK";
    await tx.product.update({ where: { id: input.productId }, data: { availability } });

    return { movement, newBalance, availability };
  });
}

export async function getInventoryOverview(params: { q?: string; page?: number; perPage?: number }) {
  const page = Math.max(params.page ?? 1, 1);
  const perPage = Math.min(params.perPage ?? 20, 100);

  const where = params.q
    ? {
        OR: [
          { sku: { contains: params.q, mode: "insensitive" as const } },
          { name: { contains: params.q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, ...where },
      select: {
        id: true,
        sku: true,
        name: true,
        division: true,
        availability: true,
        category: { select: { name: true } },
        inventory: {
          include: { warehouse: { select: { code: true, name: true } } },
        },
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where: { isActive: true, ...where } }),
  ]);

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getWarehouses() {
  return prisma.warehouse.findMany({ where: { isActive: true }, orderBy: { code: "asc" } });
}

export async function getRecentMovements(limit = 12) {
  return prisma.inventoryMovement.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      product: { select: { name: true, sku: true } },
      warehouse: { select: { code: true } },
      user: { select: { name: true } },
    },
  });
}

/** Alertas de stock bajo y lotes próximos a vencer (FEFO). */
export async function getStockAlerts() {
  const [lowStock, expiring] = await Promise.all([
    prisma.inventoryItem.findMany({
      where: { product: { isActive: true } },
      include: { product: { select: { name: true, sku: true } }, warehouse: { select: { code: true } } },
    }),
    prisma.lot.findMany({
      where: {
        quantity: { gt: 0 },
        expiresAt: { not: null, lte: new Date(Date.now() + 60 * 86400_000) },
      },
      orderBy: { expiresAt: "asc" },
      take: 8,
      include: { product: { select: { name: true, sku: true } }, warehouse: { select: { code: true } } },
    }),
  ]);

  return {
    lowStock: lowStock.filter((item) => item.onHand - item.reserved <= item.reorderPoint),
    expiring,
  };
}
