import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export async function getDashboardMetrics() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [activeProducts] = await db.select({ c: count() }).from(schema.products).where(eq(schema.products.isActive, true));
  const stockAgg = await db.select({
    onHand: sql<number>`coalesce(sum(${schema.inventoryItems.onHand}), 0)`,
    reserved: sql<number>`coalesce(sum(${schema.inventoryItems.reserved}), 0)`,
  }).from(schema.inventoryItems);
  const [pending] = await db.select({ c: count() }).from(schema.quotations).where(sql`${schema.quotations.status} IN ('RECEIVED','UNDER_REVIEW','QUOTED','NEGOTIATION')`);
  const [activeCustomers] = await db.select({ c: count() }).from(schema.customers).where(eq(schema.customers.status, "ACTIVE"));
  const [confirmedOrders] = await db.select({ c: count() }).from(schema.orders);
  const [monthQuotations] = await db.select({ c: count() }).from(schema.quotations).where(gte(schema.quotations.createdAt, startOfMonth));
  const [newLeads] = await db.select({ c: count() }).from(schema.customers).where(gte(schema.customers.createdAt, startOfMonth));
  const recent = await db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt)).limit(8);
  const [lowStockCount] = await db.select({ c: count() }).from(schema.inventoryItems).where(sql`${schema.inventoryItems.onHand} <= 10`);
  const [conversion] = await db.select({ c: count() }).from(schema.quotations).where(eq(schema.quotations.status, "CONVERTED"));
  const [totalQ] = await db.select({ c: count() }).from(schema.quotations);

  return {
    activeProducts: activeProducts.c, stockOnHand: stockAgg[0].onHand, stockReserved: stockAgg[0].reserved,
    pendingQuotations: pending.c, activeCustomers: activeCustomers.c, confirmedOrders: confirmedOrders.c,
    shipmentsInProgress: 0, monthQuotations: monthQuotations.c, growth: 0, newLeads: newLeads.c,
    lowStockCount: lowStockCount.c,
    conversionRate: totalQ.c === 0 ? 0 : Math.round((conversion.c / totalQ.c) * 100),
    topRequested: await (async () => {
      const rows = await db.select({
        productId: schema.quotationItems.productId,
        name: schema.quotationItems.description,
        quantity: sql<number>`sum(${schema.quotationItems.quantity})`,
      }).from(schema.quotationItems).groupBy(schema.quotationItems.productId, schema.quotationItems.description)
        .orderBy(sql`sum(${schema.quotationItems.quantity}) desc`).limit(5);
      return rows.map((r) => ({ productId: r.productId, name: r.name, quantity: Number(r.quantity) }));
    })(),
    recentActivity: recent.map((l) => ({ ...l, user: null })),
  };
}

export async function getPipeline() {
  const rows = await db.select({ status: schema.quotations.status, c: count(), amount: sql<number>`coalesce(sum(${schema.quotations.totalCents}), 0)` })
    .from(schema.quotations).groupBy(schema.quotations.status);
  return rows.map((r) => ({ status: r.status, count: r.c, amountCents: r.amount }));
}

export async function getQuotationsByWeek() {
  const rows = await db.select({ createdAt: schema.quotations.createdAt }).from(schema.quotations);
  const buckets = new Map<string, number>();
  for (let i = 7; i >= 0; i--) {
    const d = new Date(Date.now() - i * 7 * 86400_000);
    buckets.set(`${d.getDate()}/${d.getMonth() + 1}`, 0);
  }
  const keys = [...buckets.keys()];
  for (const row of rows) {
    const w = Math.floor((Date.now() - new Date(row.createdAt!).getTime()) / (7 * 86400_000));
    const idx = 7 - Math.min(w, 7);
    const k = keys[idx];
    if (k) buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([label, count]) => ({ label, count }));
}
