import "server-only";

import { prisma } from "@/lib/db";

export type DashboardMetrics = Awaited<ReturnType<typeof getDashboardMetrics>>;

export async function getDashboardMetrics() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [
    activeProducts,
    stockAgg,
    pendingQuotations,
    activeCustomers,
    confirmedOrders,
    shipmentsInProgress,
    monthQuotations,
    prevMonthQuotations,
    newLeads,
    topRequested,
    recentActivity,
    lowStockCount,
    conversion,
  ] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.inventoryItem.aggregate({ _sum: { onHand: true, reserved: true } }),
    prisma.quotation.count({
      where: { status: { in: ["RECEIVED", "UNDER_REVIEW", "QUOTED", "NEGOTIATION"] } },
    }),
    prisma.customer.count({ where: { status: "ACTIVE" } }),
    prisma.order.count({ where: { status: { in: ["CONFIRMED", "IN_PRODUCTION", "IN_TRANSIT"] } } }),
    prisma.shipment.count({
      where: { status: { in: ["PLANNED", "BOOKED", "IN_TRANSIT", "AT_CUSTOMS", "DISTRIBUTING"] } },
    }),
    prisma.quotation.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.quotation.count({
      where: { createdAt: { gte: startOfPrevMonth, lt: startOfMonth } },
    }),
    prisma.customer.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.quotationItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      where: { productId: { not: null } },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { name: true } } },
    }),
    prisma.inventoryItem.count({ where: { onHand: { lte: 10 } } }),
    prisma.quotation.count({ where: { status: "CONVERTED" } }),
  ]);

  const totalQuotations = await prisma.quotation.count();
  const productIds = topRequested.map((row) => row.productId).filter((id): id is string => Boolean(id));
  const products = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true, slug: true },
      })
    : [];
  const byId = new Map(products.map((p) => [p.id, p]));

  const growth =
    prevMonthQuotations === 0
      ? monthQuotations > 0
        ? 100
        : 0
      : Math.round(((monthQuotations - prevMonthQuotations) / prevMonthQuotations) * 100);

  return {
    activeProducts,
    stockOnHand: stockAgg._sum.onHand ?? 0,
    stockReserved: stockAgg._sum.reserved ?? 0,
    pendingQuotations,
    activeCustomers,
    confirmedOrders,
    shipmentsInProgress,
    monthQuotations,
    growth,
    newLeads,
    lowStockCount,
    conversionRate: totalQuotations === 0 ? 0 : Math.round((conversion / totalQuotations) * 100),
    topRequested: topRequested.map((row) => ({
      productId: row.productId,
      name: row.productId ? byId.get(row.productId)?.name ?? "Producto eliminado" : "—",
      slug: row.productId ? byId.get(row.productId)?.slug : undefined,
      quantity: row._sum.quantity ?? 0,
    })),
    recentActivity,
  };
}

export async function getPipeline() {
  const groups = await prisma.quotation.groupBy({
    by: ["status"],
    _count: { _all: true },
    _sum: { totalCents: true },
  });
  return groups.map((group) => ({
    status: group.status,
    count: group._count._all,
    amountCents: group._sum.totalCents ?? 0,
  }));
}

export async function getQuotationsByWeek() {
  const since = new Date(Date.now() - 8 * 7 * 86400_000);
  const rows = await prisma.quotation.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true },
  });
  const buckets = new Map<string, number>();
  for (let i = 7; i >= 0; i--) {
    const d = new Date(Date.now() - i * 7 * 86400_000);
    const key = `${d.getDate()}/${d.getMonth() + 1}`;
    buckets.set(key, 0);
  }
  const keys = [...buckets.keys()];
  for (const row of rows) {
    const weeksAgo = Math.floor((Date.now() - row.createdAt.getTime()) / (7 * 86400_000));
    const index = 7 - Math.min(weeksAgo, 7);
    const key = keys[index];
    if (key) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([label, count]) => ({ label, count }));
}
