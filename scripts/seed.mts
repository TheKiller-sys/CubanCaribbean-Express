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
  const catRefri = (await db.insert(schema.categories).values({ slug:"refrigeradores", name:"Refrigeradores", division:"APPLIANCE" }).returning())[0];
  const catArroz = (await db.insert(schema.categories).values({ slug:"arroz-cereales", name:"Arroz y cereales", division:"FOOD" }).returning())[0];
  const brandMabe = (await db.insert(schema.brands).values({ slug:"mabe", name:"Mabe", country:"México" }).returning())[0];
  const brandDiana = (await db.insert(schema.brands).values({ slug:"diana", name:"Diana", country:"Colombia" }).returning())[0];

  const p1 = (await db.insert(schema.products).values({
    sku:"REF-MABE-450", slug:"refrigerador-mabe-450l", name:"Refrigerador Mabe 450 L No Frost",
    division:"APPLIANCE", categoryId:catRefri.id, brandId:brandMabe.id,
    shortDescription:"Refrigerador de dos puertas con tecnología No Frost.",
    description:"Refrigerador doméstico de 450 litros con sistema No Frost.",
    availability:"IN_STOCK", voltage:"220V", frequency:"60 Hz", warrantyMonths:12,
    originCountry:"México", isFeatured:true,
  }).returning())[0];
  const p2 = (await db.insert(schema.products).values({
    sku:"ARR-DIA-50", slug:"arroz-diana-50kg", name:"Arroz blanco Diana saco 50 kg",
    division:"FOOD", categoryId:catArroz.id, brandId:brandDiana.id,
    shortDescription:"Arroz blanco de grano largo, saco de 50 kg.",
    description:"Arroz blanco de grano largo seleccionado.",
    availability:"IN_STOCK", originCountry:"Colombia", storageConditions:"Lugar seco, 15-25 °C",
    shelfLifeDays:540, isFeatured:true,
  }).returning())[0];
  const p3 = (await db.insert(schema.products).values({
    sku:"ACE-FAV-5", slug:"aceite-la-favorita-5l", name:"Aceite de girasol La Favorita 5 L",
    division:"FOOD", categoryId:catArroz.id, brandId:brandDiana.id,
    shortDescription:"Aceite de girasol refinado, garrafa de 5 litros.",
    description:"Aceite de girasol refinado de uso culinario.",
    priceCents:245000, isQuoteOnly:false, availability:"IN_STOCK",
    originCountry:"España", isFeatured:true,
  }).returning())[0];

  await db.insert(schema.inventoryItems).values([
    { productId:p1.id, warehouseId:wh.id, onHand:24 },
    { productId:p2.id, warehouseId:wh.id, onHand:120 },
    { productId:p3.id, warehouseId:wh.id, onHand:210 },
  ]);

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

  await db.insert(schema.quotationItems).values({
    quotationId:q.id, productId:p3.id, sku:"ACE-FAV-5",
    description:"Aceite de girasol La Favorita 5 L",
    quantity:20, unitPriceCents:245000, lineTotalCents:245000*20,
  });
  await db.insert(schema.quotationEvents).values({
    quotationId:q.id, toStatus:"RECEIVED", note:"Solicitud recibida desde el sitio web.",
  });

  console.log("\n✔ Seed completado.");
  console.log("  admin@cubancaribbean.example / Admin1234!Cambiar");
  console.log("  comercial@cubancaribbean.example / Comercial1234!");
  console.log("  almacen@cubancaribbean.example / Almacen1234!");
}
main().catch((e)=>{ console.error(e); process.exit(1); });
