import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { adjustStock } from "@/lib/services/inventory";
import { DomainError } from "@/lib/services/quotations";
import {
  createCategory,
  createProduct,
  createUser,
  createWarehouse,
  getStock,
  resetDatabase,
} from "../helpers/fixtures";

let user: { id: string };
let warehouse: { id: string };
let product: { id: string };
let otherProduct: { id: string };

beforeEach(async () => {
  await resetDatabase();
  const category = await createCategory();
  user = await createUser({ role: "WAREHOUSE" });
  warehouse = await createWarehouse();
  product = await createProduct({ categoryId: category.id });
  otherProduct = await createProduct({ categoryId: category.id });
});

const base = () => ({
  productId: product.id,
  warehouseId: warehouse.id,
  userId: user.id,
});

describe("adjustStock — entradas y salidas", () => {
  it("crea el registro de inventario en la primera recepción", async () => {
    const result = await adjustStock({ ...base(), type: "RECEIPT", quantity: 25 });

    expect(result.movement.type).toBe("RECEIPT");
    expect(result.movement.previousBalance).toBe(0);
    expect(result.movement.newBalance).toBe(25);
    expect(result.newBalance).toBe(25);
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 25, reserved: 0 });
  });

  it("sincroniza la disponibilidad del catálogo con el stock real", async () => {
    const conStock = await adjustStock({ ...base(), type: "RECEIPT", quantity: 25 });
    expect(conStock.availability).toBe("IN_STOCK");

    const bajo = await adjustStock({ ...base(), type: "ADJUSTMENT", quantity: 5 });
    expect(bajo.availability).toBe("LOW_STOCK");

    // Un ADJUSTMENT a 0 está bloqueado por la guarda de cantidad (> 0),
    // así que el vaciado real se hace con una salida completa.
    const agotado = await adjustStock({ ...base(), type: "ISSUE", quantity: 5 });
    expect(agotado.availability).toBe("ON_ORDER");

    const persisted = await prisma.product.findUnique({ where: { id: product.id } });
    expect(persisted?.availability).toBe("ON_ORDER");
  });

  it("rechaza un ADJUSTMENT a cero: no se puede vaciar stock con un ajuste", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });

    await expect(adjustStock({ ...base(), type: "ADJUSTMENT", quantity: 0 })).rejects.toThrow(
      /mayor que cero/,
    );

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 0 });
  });

  it("acumula recepciones sucesivas", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 15 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 25, reserved: 0 });
  });

  it("descuenta en una salida y deja el saldo correcto", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 30 });
    const result = await adjustStock({ ...base(), type: "ISSUE", quantity: 12 });

    expect(result.movement.previousBalance).toBe(30);
    expect(result.movement.newBalance).toBe(18);
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 18, reserved: 0 });
  });

  it("permite dejar el stock a cero exacto", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 7 });
    await adjustStock({ ...base(), type: "ISSUE", quantity: 7 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 0, reserved: 0 });
  });

  it("registra una pérdida como movimiento negativo", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 20 });
    const movement = await adjustStock({ ...base(), type: "LOSS", quantity: 5 });

    expect(movement.newBalance).toBe(15);
  });

  it("separa el inventario por almacén", async () => {
    const second = await createWarehouse();
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), warehouseId: second.id, type: "RECEIPT", quantity: 4 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 0 });
    expect(await getStock(product.id, second.id)).toEqual({ onHand: 4, reserved: 0 });
  });

  it("separa el inventario por producto en el mismo almacén", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), productId: otherProduct.id, type: "RECEIPT", quantity: 3 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 0 });
    expect(await getStock(otherProduct.id, warehouse.id)).toEqual({ onHand: 3, reserved: 0 });
  });
});

describe("adjustStock — validaciones", () => {
  it("rechaza cantidades no positivas", async () => {
    for (const quantity of [0, -1, -100]) {
      await expect(adjustStock({ ...base(), type: "RECEIPT", quantity })).rejects.toThrow(DomainError);
    }
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 0, reserved: 0 });
  });

  it("el error de cantidad inválida no deja movimiento registrado", async () => {
    await expect(adjustStock({ ...base(), type: "RECEIPT", quantity: 0 })).rejects.toThrow(/mayor que cero/);
    expect(await prisma.inventoryMovement.count()).toBe(0);
  });

  it("rechaza sacar más stock del disponible y no altera el saldo", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 5 });

    await expect(adjustStock({ ...base(), type: "ISSUE", quantity: 6 })).rejects.toThrow(/Stock insuficiente/);

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 5, reserved: 0 });
  });

  it("expone el código INSUFFICIENT_STOCK para la capa HTTP", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 2 });

    const error = await adjustStock({ ...base(), type: "ISSUE", quantity: 99 }).catch((e) => e);
    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("INSUFFICIENT_STOCK");
  });

  it("no registra movimiento cuando la salida falla por stock insuficiente", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 2 });
    const before = await prisma.inventoryMovement.count();

    await expect(adjustStock({ ...base(), type: "ISSUE", quantity: 99 })).rejects.toThrow(DomainError);

    expect(await prisma.inventoryMovement.count()).toBe(before);
  });
});

describe("adjustStock — ajustes", () => {
  it("interpreta ADJUSTMENT como el saldo final observado, no como un delta", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 50 });

    const movement = await adjustStock({ ...base(), type: "ADJUSTMENT", quantity: 40 });

    expect(movement.newBalance).toBe(40);
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 40, reserved: 0 });
  });

  it("permite ajustar a la baja hasta un valor menor que el actual", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 80 });
    await adjustStock({ ...base(), type: "ADJUSTMENT", quantity: 3 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 3, reserved: 0 });
  });
});

describe("adjustStock — reservas", () => {
  it("la reserva no modifica el stock físico", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 4 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 4 });
  });

  it("acumula reservas mientras haya unidades libres", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 4 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 3 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 7 });
  });

  it("rechaza reservar más que las unidades libres", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 5 });

    const error = await adjustStock({ ...base(), type: "RESERVATION", quantity: 6 }).catch((e) => e);

    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("INSUFFICIENT_FREE");
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 5, reserved: 0 });
  });

  it("cuenta las reservas previas para calcular las unidades libres", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 5 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 4 });

    // Libres = 5 - 4 = 1, así que reservar 2 debe fallar
    await expect(adjustStock({ ...base(), type: "RESERVATION", quantity: 2 })).rejects.toThrow(
      DomainError,
    );
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 5, reserved: 4 });
  });

  it("no permite reservar sin unidades libres aunque haya stock total", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 3 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 3 });

    await expect(adjustStock({ ...base(), type: "RESERVATION", quantity: 1 })).rejects.toThrow(
      DomainError,
    );
  });

  it("la liberación reduce lo reservado sin tocar el stock", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 6 });
    await adjustStock({ ...base(), type: "RELEASE", quantity: 2 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 4 });
  });

  it("la liberación no deja reservas negativas", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });
    await adjustStock({ ...base(), type: "RESERVATION", quantity: 3 });
    await adjustStock({ ...base(), type: "RELEASE", quantity: 99 });

    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 10, reserved: 0 });
  });
});

describe("adjustStock — auditoría", () => {
  it("registra cada movimiento con producto, almacén, responsable y notas", async () => {
    await adjustStock({
      ...base(),
      type: "RECEIPT",
      quantity: 15,
      notes: "Contenedor MSKU-123",
      referenceType: "SHIPMENT",
      referenceId: "shp-1",
    });

    const movement = await prisma.inventoryMovement.findFirst();
    expect(movement).not.toBeNull();
    expect(movement).toMatchObject({
      productId: product.id,
      warehouseId: warehouse.id,
      userId: user.id,
      type: "RECEIPT",
      quantity: 15,
      previousBalance: 0,
      newBalance: 15,
      notes: "Contenedor MSKU-123",
      referenceType: "SHIPMENT",
      referenceId: "shp-1",
    });
  });

  it("guarda el historial completo en orden", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 20 });
    await adjustStock({ ...base(), type: "ISSUE", quantity: 5 });
    await adjustStock({ ...base(), type: "LOSS", quantity: 2 });

    const movements = await prisma.inventoryMovement.findMany({
      orderBy: { createdAt: "asc" },
      select: { type: true, previousBalance: true, newBalance: true },
    });

    expect(movements.map((m) => [m.type, m.previousBalance, m.newBalance])).toEqual([
      ["RECEIPT", 0, 20],
      ["ISSUE", 20, 15],
      ["LOSS", 15, 13],
    ]);
  });
});

describe("adjustStock — lotes", () => {
  it("crea el lote en la primera recepción con código", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 40, lotCode: "L-2025-01" });

    const lot = await prisma.lot.findUnique({
      where: {
        productId_warehouseId_code: {
          productId: product.id,
          warehouseId: warehouse.id,
          code: "L-2025-01",
        },
      },
    });

    expect(lot).not.toBeNull();
    expect(lot?.quantity).toBe(40);
  });

  it("incrementa el lote existente en recepciones posteriores", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10, lotCode: "L-A" });
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 5, lotCode: "L-A" });

    const lot = await prisma.lot.findUnique({
      where: {
        productId_warehouseId_code: {
          productId: product.id,
          warehouseId: warehouse.id,
          code: "L-A",
        },
      },
    });

    expect(lot?.quantity).toBe(15);
  });

  it("guarda la caducidad del lote para el control FEFO", async () => {
    const expiresAt = new Date("2026-06-30T00:00:00.000Z");
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 8, lotCode: "L-VENCE", expiresAt });

    const lot = await prisma.lot.findFirst({ where: { code: "L-VENCE" } });
    expect(lot?.expiresAt?.toISOString()).toBe(expiresAt.toISOString());
  });

  it("mantiene lotes independientes del mismo producto", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10, lotCode: "L-1" });
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 20, lotCode: "L-2" });

    const lots = await prisma.lot.findMany({ orderBy: { code: "asc" } });
    expect(lots.map((l) => [l.code, l.quantity])).toEqual([
      ["L-1", 10],
      ["L-2", 20],
    ]);
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: 30, reserved: 0 });
  });
});

describe("adjustStock — concurrencia", () => {
  it("no pierde unidades con recepciones simultáneas del mismo SKU", async () => {
    const paralelas = 8;
    const unidades = 5;

    await Promise.all(
      Array.from({ length: paralelas }, () =>
        adjustStock({ ...base(), type: "RECEIPT", quantity: unidades }),
      ),
    );

    const expected = paralelas * unidades;
    expect(await getStock(product.id, warehouse.id)).toEqual({ onHand: expected, reserved: 0 });

    // Un único InventoryItem por (producto, almacén)
    expect(
      await prisma.inventoryItem.count({ where: { productId: product.id, warehouseId: warehouse.id } }),
    ).toBe(1);

    // El historial debe encadenar los saldos sin huecos
    const movements = await prisma.inventoryMovement.findMany({ orderBy: { createdAt: "asc" } });
    expect(movements).toHaveLength(paralelas);
    for (const movement of movements) {
      expect(movement.newBalance - movement.previousBalance).toBe(unidades);
    }
    expect(Math.max(...movements.map((m) => m.newBalance))).toBe(expected);
  });

  it("no permite sobrevender con salidas simultáneas", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 10 });

    const intentos = await Promise.allSettled(
      Array.from({ length: 10 }, () => adjustStock({ ...base(), type: "ISSUE", quantity: 2 })),
    );

    const exitosos = intentos.filter((r) => r.status === "fulfilled").length;
    const fallidos = intentos.filter((r) => r.status === "rejected").length;

    expect(exitosos).toBe(5);
    expect(fallidos).toBe(5);

    const stock = await getStock(product.id, warehouse.id);
    expect(stock.onHand).toBe(0);
    expect(stock.onHand).toBeGreaterThanOrEqual(0);
  });

  it("mantiene la reserva acotada con reservas simultáneas", async () => {
    await adjustStock({ ...base(), type: "RECEIPT", quantity: 6 });

    await Promise.allSettled(
      Array.from({ length: 6 }, () => adjustStock({ ...base(), type: "RESERVATION", quantity: 2 })),
    );

    const stock = await getStock(product.id, warehouse.id);
    expect(stock.onHand).toBe(6);
    expect(stock.reserved).toBeLessThanOrEqual(6);
  });
});
