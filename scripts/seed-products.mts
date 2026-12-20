import { readFileSync } from "node:fs";
import { db, schema } from "../src/lib/db/index.ts";
import { eq } from "drizzle-orm";

type ProductSeed = {
  sku: string; slug: string; name: string;
  division: "APPLIANCE" | "FOOD" | "ROPA" | "BEAUTY" | "TECH" | "ENERGY";
  categorySlug: string; brandName: string | null; brandCountry?: string | null;
  model?: string | null; shortDescription: string; description: string;
  priceCents: number; currency?: string; isQuoteOnly?: boolean; isFeatured?: boolean;
  availability?: "IN_STOCK" | "LOW_STOCK" | "IN_TRANSIT" | "ON_ORDER" | "DISCONTINUED";
  voltage?: string | null; frequency?: string | null; warrantyMonths?: number | null;
  originCountry?: string | null; storageConditions?: string | null;
  shelfLifeDays?: number | null; netWeightGrams?: number | null;
  unitsPerCase?: number | null; imageUrl: string | null;
};

const CATEGORIES: Record<string, { division: string; name: string }> = {
  "ropa-hombres":       { division: "ROPA",      name: "Ropa para hombres" },
  "ropa-mujeres":       { division: "ROPA",      name: "Ropa para mujeres" },
  "calzado-accesorios": { division: "ROPA",      name: "Calzado y accesorios" },
  "belleza-higiene":    { division: "BEAUTY",    name: "Belleza, higiene y cuidado personal" },
  "tecnologia":         { division: "TECH",      name: "Tecnología y accesorios electrónicos" },
  "electrodomesticos":  { division: "APPLIANCE", name: "Electrodomésticos" },
  "energia-solar":      { division: "ENERGY",    name: "Energía solar y almacenamiento eléctrico" },
};

function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[''`]/g, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function placeholderSvg(text: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#f3f4f6"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#9ca3af">${text.replace(/[<>&]/g, "").slice(0, 60)}</text></svg>`;
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

async function downloadImage(url: string | null, fallbackLabel: string): Promise<string> {
  if (!url) return placeholderSvg(fallbackLabel);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CCX-Seed/1.0)" },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const mime = res.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
    if (!mime.startsWith("image/")) throw new Error(`content-type ${mime}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 500) throw new Error("imagen demasiado pequeña");
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch (e) {
    return placeholderSvg(fallbackLabel);
  }
}

async function main() {
  console.log("[seed-products] leyendo scripts/data/products.json…");
  const items: ProductSeed[] = JSON.parse(readFileSync("./scripts/data/products.json", "utf8"));
  if (!Array.isArray(items) || items.length === 0) {
    console.log("[seed-products] json vacío. Nada que insertar.");
    return;
  }
  console.log(`[seed-products] ${items.length} productos`);

  const catIds = new Map<string, string>();
  for (const [slug, meta] of Object.entries(CATEGORIES)) {
    const ex = await db.select().from(schema.categories).where(eq(schema.categories.slug, slug)).limit(1);
    if (ex.length) { catIds.set(slug, ex[0].id); continue; }
    const [row] = await db.insert(schema.categories).values({ slug, name: meta.name, division: meta.division }).returning();
    catIds.set(slug, row.id);
  }
  console.log(`[seed-products] categorías: ${catIds.size}`);

  const brandIds = new Map<string, string>();
  const brandNames = Array.from(new Set(items.map(i => i.brandName).filter(Boolean) as string[]));
  for (const name of brandNames) {
    const slug = slugify(name);
    const ex = await db.select().from(schema.brands).where(eq(schema.brands.slug, slug)).limit(1);
    if (ex.length) { brandIds.set(name, ex[0].id); continue; }
    const country = items.find(i => i.brandName === name)?.brandCountry ?? null;
    const [row] = await db.insert(schema.brands).values({ slug, name, country: country ?? undefined }).returning();
    brandIds.set(name, row.id);
  }
  console.log(`[seed-products] marcas: ${brandIds.size}`);

  let warehouse = (await db.select().from(schema.warehouses).limit(1))[0];
  if (!warehouse) {
    [warehouse] = await db.insert(schema.warehouses).values({
      code: "ALM-HAV", name: "Almacén Central La Habana", city: "La Habana",
    }).returning();
  }

  let okImg = 0, failImg = 0, inserted = 0, skipped = 0;
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    const catId = catIds.get(p.categorySlug);
    if (!catId) { console.warn(`⚠ cat desconocida ${p.categorySlug} en ${p.sku}`); continue; }
    const ex = await db.select().from(schema.products).where(eq(schema.products.slug, p.slug)).limit(1);
    if (ex.length) { skipped++; continue; }

    const img = await downloadImage(p.imageUrl, p.name);
    if (img.startsWith("data:image/svg")) failImg++; else okImg++;

    const [row] = await db.insert(schema.products).values({
      sku: p.sku, slug: p.slug, name: p.name, division: p.division,
      categoryId: catId, brandId: p.brandName ? brandIds.get(p.brandName) ?? null : null,
      model: p.model ?? null, shortDescription: p.shortDescription, description: p.description,
      priceCents: p.priceCents, currency: p.currency ?? "USD",
      isQuoteOnly: p.isQuoteOnly ?? false, isFeatured: p.isFeatured ?? false,
      availability: p.availability ?? "ON_ORDER",
      voltage: p.voltage ?? null, frequency: p.frequency ?? null,
      warrantyMonths: p.warrantyMonths ?? null, originCountry: p.originCountry ?? null,
      storageConditions: p.storageConditions ?? null, shelfLifeDays: p.shelfLifeDays ?? null,
      netWeightGrams: p.netWeightGrams ?? null, unitsPerCase: p.unitsPerCase ?? null,
    }).returning();

    await db.insert(schema.productImages).values({
      productId: row.id, url: img, alt: p.name, isPrimary: true, sortOrder: 0,
    });
    await db.insert(schema.inventoryItems).values({
      productId: row.id, warehouseId: warehouse.id, onHand: 0,
    });
    inserted++;
    if ((i + 1) % 20 === 0) console.log(`[seed-products] ${i + 1}/${items.length} (ok=${okImg}, placeholder=${failImg})`);
  }

  console.log("\n✔ Seed de productos completado.");
  console.log(`  insertados: ${inserted}  omitidos: ${skipped}`);
  console.log(`  imágenes descargadas: ${okImg}  placeholders: ${failImg}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
