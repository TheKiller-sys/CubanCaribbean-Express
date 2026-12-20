import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Availability } from "@/lib/db/schema";

export type ProductCardData = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  shortDescription: string;
  division: string;
  availability: "IN_STOCK" | "LOW_STOCK" | "IN_TRANSIT" | "ON_ORDER" | "DISCONTINUED";
  priceCents: number | null;
  currency: string;
  isQuoteOnly: boolean;
  isFeatured: boolean;
  category: { name: string; slug: string };
  brand: { name: string; slug: string } | null;
  images: { url: string; alt: string | null }[];
};

export type CatalogFilters = {
  q?: string;
  division?: string;
  category?: string;
  brand?: string;
  availability?: Availability;
  featured?: boolean;
  sort?: "relevance" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "newest";
  page?: number;
  perPage?: number;
};

function buildWhere(f: CatalogFilters) {
  const w = [eq(schema.products.isActive, true)];
  if (f.division) w.push(eq(schema.products.division, f.division));
  if (f.category) w.push(eq(schema.categories.slug, f.category));
  if (f.brand) w.push(eq(schema.brands.slug, f.brand));
  if (f.availability) w.push(eq(schema.products.availability, f.availability));
  if (f.featured) w.push(eq(schema.products.isFeatured, true));
  if (f.q) {
    const q = `%${f.q.toLowerCase()}%`;
    w.push(
      sql`(
        lower(${schema.products.name}) like ${q} OR
        lower(${schema.products.sku}) like ${q} OR
        lower(${schema.products.shortDescription}) like ${q} OR
        lower(${schema.brands.name}) like ${q} OR
        lower(${schema.categories.name}) like ${q}
      )`
    );
  }
  return and(...w);
}

function orderBy(sort: CatalogFilters["sort"]) {
  switch (sort) {
    case "name-asc": return [asc(schema.products.name)];
    case "name-desc": return [desc(schema.products.name)];
    case "price-asc": return [asc(schema.products.priceCents)];
    case "price-desc": return [desc(schema.products.priceCents)];
    case "newest": return [desc(schema.products.createdAt)];
    default: return [desc(schema.products.isFeatured), asc(schema.products.name)];
  }
}

export async function listProducts(filters: CatalogFilters) {
  const perPage = Math.min(Math.max(filters.perPage ?? 12, 1), 48);
  const page = Math.max(filters.page ?? 1, 1);
  const where = buildWhere(filters);

  const rows = await db
    .select({
      id: schema.products.id,
      slug: schema.products.slug,
      sku: schema.products.sku,
      name: schema.products.name,
      shortDescription: schema.products.shortDescription,
      division: schema.products.division,
      availability: schema.products.availability,
      priceCents: schema.products.priceCents,
      currency: schema.products.currency,
      isQuoteOnly: schema.products.isQuoteOnly,
      isFeatured: schema.products.isFeatured,
      categoryName: schema.categories.name,
      categorySlug: schema.categories.slug,
      brandName: schema.brands.name,
      brandSlug: schema.brands.slug,
      imageUrl: schema.productImages.url,
      imageAlt: schema.productImages.alt,
    })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .leftJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .leftJoin(schema.productImages, and(eq(schema.productImages.productId, schema.products.id), eq(schema.productImages.isPrimary, true)))
    .where(where)
    .orderBy(...orderBy(filters.sort))
    .limit(perPage)
    .offset((page - 1) * perPage);

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .leftJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .where(where);

  const items: ProductCardData[] = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    sku: r.sku,
    name: r.name,
    shortDescription: r.shortDescription,
    division: r.division,
    availability: r.availability,
    priceCents: r.priceCents,
    currency: r.currency,
    isQuoteOnly: r.isQuoteOnly,
    isFeatured: r.isFeatured,
    category: { name: r.categoryName, slug: r.categorySlug },
    brand: r.brandName ? { name: r.brandName, slug: r.brandSlug! } : null,
    images: r.imageUrl ? [{ url: r.imageUrl, alt: r.imageAlt }] : [],
  }));

  return {
    items,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getProductBySlug(slug: string) {
  const normalizedSlug = slug.toLowerCase().trim();
  const [p] = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.slug, normalizedSlug), eq(schema.products.isActive, true)))
    .limit(1);
  if (!p) return null;
  
  const [category] = await db.select().from(schema.categories).where(eq(schema.categories.id, p.categoryId));
  const [brand] = p.brandId ? await db.select().from(schema.brands).where(eq(schema.brands.id, p.brandId)) : [null];
  const images = await db.select().from(schema.productImages).where(eq(schema.productImages.productId, p.id)).orderBy(asc(schema.productImages.sortOrder));
  const inventory = await db.select().from(schema.inventoryItems).where(eq(schema.inventoryItems.productId, p.id));
  
  return { ...p, category, brand: brand || null, images, inventory, variants: [], lots: [], supplier: null };
}

export async function getRelatedProducts(productId: string, categoryId: string, limit = 4): Promise<ProductCardData[]> {
  const rows = await db
    .select({
      id: schema.products.id, slug: schema.products.slug, sku: schema.products.sku,
      name: schema.products.name, shortDescription: schema.products.shortDescription,
      division: schema.products.division, availability: schema.products.availability,
      priceCents: schema.products.priceCents, currency: schema.products.currency,
      isQuoteOnly: schema.products.isQuoteOnly, isFeatured: schema.products.isFeatured,
      categoryName: schema.categories.name, categorySlug: schema.categories.slug,
      brandName: schema.brands.name, brandSlug: schema.brands.slug,
      imageUrl: schema.productImages.url,
      imageAlt: schema.productImages.alt,
    })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .leftJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .leftJoin(
      schema.productImages,
      and(
        eq(schema.productImages.productId, schema.products.id),
        eq(schema.productImages.isPrimary, true),
      ),
    )
    .where(and(
      eq(schema.products.categoryId, categoryId),
      eq(schema.products.isActive, true),
      sql`${schema.products.id} <> ${productId}`,
    ))
    .orderBy(desc(schema.products.isFeatured))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id, slug: r.slug, sku: r.sku, name: r.name,
    shortDescription: r.shortDescription, division: r.division,
    availability: r.availability, priceCents: r.priceCents,
    currency: r.currency, isQuoteOnly: r.isQuoteOnly, isFeatured: r.isFeatured,
    category: { name: r.categoryName, slug: r.categorySlug },
    brand: r.brandName ? { name: r.brandName, slug: r.brandSlug! } : null,
    images: r.imageUrl ? [{ url: r.imageUrl, alt: r.imageAlt }] : [],
  }));
}

export async function getCategories(division?: string) {
  const where = division
    ? and(eq(schema.categories.isActive, true), eq(schema.categories.division, division))
    : eq(schema.categories.isActive, true);
  const rows = await db.select().from(schema.categories).where(where).orderBy(asc(schema.categories.division), asc(schema.categories.sortOrder));
  const counts = await db
    .select({ categoryId: schema.products.categoryId, c: count() })
    .from(schema.products)
    .where(eq(schema.products.isActive, true))
    .groupBy(schema.products.categoryId);
  const map = new Map(counts.map((r) => [r.categoryId, r.c]));
  return rows.map((c) => ({ ...c, _count: { products: map.get(c.id) ?? 0 } }));
}

export async function getBrands() {
  const rows = await db.select().from(schema.brands).where(eq(schema.brands.isActive, true)).orderBy(asc(schema.brands.name));
  const counts = await db
    .select({ brandId: schema.products.brandId, c: count() })
    .from(schema.products)
    .where(eq(schema.products.isActive, true))
    .groupBy(schema.products.brandId);
  const map = new Map(counts.map((r) => [r.brandId!, r.c]));
  return rows.map((b) => ({ ...b, _count: { products: map.get(b.id) ?? 0 } }));
}

export async function getBrandBySlug(slug: string) {
  const [brand] = await db.select().from(schema.brands).where(eq(schema.brands.slug, slug)).limit(1);
  if (!brand) return null;
  const products = await getProductsByBrandId(brand.id, 24);
  return { ...brand, products };
}

async function getProductsByBrandId(brandId: string, limit: number): Promise<ProductCardData[]> {
  const rows = await db
    .select({
      id: schema.products.id, slug: schema.products.slug, sku: schema.products.sku,
      name: schema.products.name, shortDescription: schema.products.shortDescription,
      division: schema.products.division, availability: schema.products.availability,
      priceCents: schema.products.priceCents, currency: schema.products.currency,
      isQuoteOnly: schema.products.isQuoteOnly, isFeatured: schema.products.isFeatured,
      categoryName: schema.categories.name, categorySlug: schema.categories.slug,
      brandName: schema.brands.name, brandSlug: schema.brands.slug,
      imageUrl: schema.productImages.url,
      imageAlt: schema.productImages.alt,
    })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .leftJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .leftJoin(
      schema.productImages,
      and(
        eq(schema.productImages.productId, schema.products.id),
        eq(schema.productImages.isPrimary, true),
      ),
    )
    .where(and(eq(schema.products.brandId, brandId), eq(schema.products.isActive, true)))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id, slug: r.slug, sku: r.sku, name: r.name,
    shortDescription: r.shortDescription, division: r.division,
    availability: r.availability, priceCents: r.priceCents,
    currency: r.currency, isQuoteOnly: r.isQuoteOnly, isFeatured: r.isFeatured,
    category: { name: r.categoryName, slug: r.categorySlug },
    brand: r.brandName ? { name: r.brandName, slug: r.brandSlug! } : null,
    images: r.imageUrl ? [{ url: r.imageUrl, alt: r.imageAlt }] : [],
  }));
}

export async function getFeaturedProducts(limit = 6): Promise<ProductCardData[]> {
  const rows = await db
    .select({
      id: schema.products.id, slug: schema.products.slug, sku: schema.products.sku,
      name: schema.products.name, shortDescription: schema.products.shortDescription,
      division: schema.products.division, availability: schema.products.availability,
      priceCents: schema.products.priceCents, currency: schema.products.currency,
      isQuoteOnly: schema.products.isQuoteOnly, isFeatured: schema.products.isFeatured,
      categoryName: schema.categories.name, categorySlug: schema.categories.slug,
      brandName: schema.brands.name, brandSlug: schema.brands.slug,
      imageUrl: schema.productImages.url,
      imageAlt: schema.productImages.alt,
    })
    .from(schema.products)
    .innerJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
    .leftJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
    .leftJoin(
      schema.productImages,
      and(
        eq(schema.productImages.productId, schema.products.id),
        eq(schema.productImages.isPrimary, true),
      ),
    )
    .where(and(eq(schema.products.isActive, true), eq(schema.products.isFeatured, true)))
    .orderBy(desc(schema.products.updatedAt))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id, slug: r.slug, sku: r.sku, name: r.name,
    shortDescription: r.shortDescription, division: r.division,
    availability: r.availability, priceCents: r.priceCents,
    currency: r.currency, isQuoteOnly: r.isQuoteOnly, isFeatured: r.isFeatured,
    category: { name: r.categoryName, slug: r.categorySlug },
    brand: r.brandName ? { name: r.brandName, slug: r.brandSlug! } : null,
    images: r.imageUrl ? [{ url: r.imageUrl, alt: r.imageAlt }] : [],
  }));
}

export async function getCatalogStats() {
  const [p] = await db.select({ c: count() }).from(schema.products).where(eq(schema.products.isActive, true));
  const [a] = await db.select({ c: count() }).from(schema.products).where(and(eq(schema.products.isActive, true), eq(schema.products.division, "APPLIANCE")));
  const [f] = await db.select({ c: count() }).from(schema.products).where(and(eq(schema.products.isActive, true), eq(schema.products.division, "FOOD")));
  const [b] = await db.select({ c: count() }).from(schema.brands).where(eq(schema.brands.isActive, true));
  const [c] = await db.select({ c: count() }).from(schema.categories).where(eq(schema.categories.isActive, true));
  return { products: p.c, appliances: a.c, foods: f.c, brands: b.c, categories: c.c };
}

export async function quickSearch(term: string, limit = 6) {
  const q = term.trim().toLowerCase();
  if (q.length < 2) return [];
  const pattern = `%${q}%`;
  return db.select({ id: schema.products.id, slug: schema.products.slug, name: schema.products.name, sku: schema.products.sku, division: schema.products.division })
    .from(schema.products)
    .where(and(
      eq(schema.products.isActive, true),
      sql`(lower(${schema.products.name}) like ${pattern} OR lower(${schema.products.sku}) like ${pattern})`
    ))
    .limit(limit);
}
