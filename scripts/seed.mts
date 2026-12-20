import { db, schema } from "../src/lib/db/index.ts";
import { hash } from "@node-rs/argon2";
const ARGON = { memoryCost: 19456, timeCost: 2, parallelism: 1, algorithm: 2 as const };
async function main() {
  console.log("[seed] limpiando…");
  for (const t of [
    schema.auditLogs, schema.notifications, schema.contactMessages, schema.articles,
    schema.supplierInquiries, schema.shipmentOrders, schema.shipmentDocuments, schema.shipments,
    schema.orderItems, schema.orders, schema.quotationEvents, schema.quotationItems,
    schema.quotations, schema.activities, schema.customerContacts, schema.customers,
    schema.inventoryMovements, schema.lots, schema.inventoryItems,
    schema.productVariants, schema.productImages, schema.products,
    schema.categories, schema.brands, schema.suppliers, schema.warehouses,
    schema.sessions, schema.users, schema.settings,
  ]) await db.delete(t);

  const admin = (await db.insert(schema.users).values({
    email:"admin@cubancaribbean.example", name:"Administrador General", role:"SUPER_ADMIN",
    passwordHash: await hash("Admin1234!Cambiar", ARGON),
  }).returning())[0];
  const sales = (await db.insert(schema.users).values({
    email:"comercial@cubancaribbean.example", name:"Equipo Comercial", role:"SALES",
    passwordHash: await hash("Comercial1234!", ARGON),
  }).returning())[0];
  await db.insert(schema.users).values({
    email:"almacen@cubancaribbean.example", name:"Responsable de Almacén", role:"WAREHOUSE",
    passwordHash: await hash("Almacen1234!", ARGON),
  });

  const wh = (await db.insert(schema.warehouses).values({ code:"ALM-HAV", name:"Almacén Central La Habana", city:"La Habana" }).returning())[0];
  // Productos demo eliminados. Los productos reales se cargan vía scripts/seed-products.mts

  console.log("[seed] invocando seed de productos reales…");
  const { execSync } = await import("node:child_process");
  try { execSync("npx tsx scripts/seed-products.mts", { stdio: "inherit" }); }
  catch (e) { console.error("[seed] ⚠ seed-products falló:", e); }

  const cust = (await db.insert(schema.customers).values({
    code:"CL-0001", type:"DISTRIBUTOR", status:"ACTIVE", name:"María Fernández",
    companyName:"Distribuidora Habana Norte", email:"compras@habananorte.example",
    phone:"+53 555 000 111", country:"Cuba", city:"La Habana",
    destinationCity:"La Habana", source:"WEBSITE", ownerUserId:sales.id,
  }).returning())[0];

  const q = (await db.insert(schema.quotations).values({
    reference:"COT-2026-0001", customerId:cust.id, customerName:cust.name, email:cust.email,
    phone:cust.phone, customerType:"DISTRIBUTOR", companyName:cust.companyName,
    destination:"La Habana", status:"QUOTED", currency:"USD",
    subtotalCents:245000*20, totalCents:245000*20+45000, shippingCents:45000,
    assignedToId:sales.id,
  }).returning())[0];

  // Buscar un producto real para la cotización demo (en lugar del antiguo p3)
  const demoProd = (await db.select().from(schema.products).limit(1))[0];
  if (demoProd) {
    await db.insert(schema.quotationItems).values({
      quotationId:q.id, productId:demoProd.id, sku:demoProd.sku,
      description:demoProd.name,
      quantity:20, unitPriceCents:demoProd.priceCents ?? 0,
      lineTotalCents:(demoProd.priceCents ?? 0)*20,
    });
  } else {
    console.warn("[seed] ⚠ no hay productos para asociar a la cotización demo");
  }
  await db.insert(schema.quotationEvents).values({
    quotationId:q.id, toStatus:"RECEIVED", note:"Solicitud recibida desde el sitio web.",
  });

  console.log("\n✔ Seed completado.");
  console.log("  admin@cubancaribbean.example / Admin1234!Cambiar");
  console.log("  comercial@cubancaribbean.example / Comercial1234!");
  console.log("  almacen@cubancaribbean.example / Almacen1234!");
}
main().catch((e)=>{ console.error(e); process.exit(1); });
