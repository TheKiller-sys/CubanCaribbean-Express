import "server-only";

import { prisma } from "@/lib/db";
import type { Availability, Division, Prisma } from "@prisma/client";

export type CatalogFilters = {
  q?: string;
  division?: Division;
  category?: string;
  brand?: string;
  availability?: Availability;
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: "relevance" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "newest";
  page?: number;
  perPage?: number;
};

export const PRODUCT_CARD_SELECT = {
  id: true,
  slug: true,
  sku: true,
  name: true,
  shortDescription: true,
  division: true,
  availability: true,
  priceCents: true,
  currency: true,
  isQuoteOnly: true,
  isFeatured: true,
  category: { select: { name: true, slug: true } },
  brand: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true }, orderBy: { sortOrder: "asc" }, take: 1 },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof PRODUCT_CARD_SELECT }>;

function orderBy(sort: CatalogFilters["sort"]): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "name-asc":
      return [{ name: "asc" }];
    case "name-desc":
      return [{ name: "desc" }];
    case "price-asc":
      return [{ priceCents: "asc" }];
    case "price-desc":
      return [{ priceCents: "desc" }];
    case "newest":
      return [{ createdAt: "desc" }];
    default:
      return [{ isFeatured: "desc" }, { name: "asc" }];
  }
}

export async function listProducts(filters: CatalogFilters) {
  const perPage = Math.min(Math.max(filters.perPage ?? 12, 1), 48);
  const page = Math.max(filters.page ?? 1, 1);

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    ...(filters.division ? { division: filters.division } : {}),
    ...(filters.category ? { category: { slug: filters.category } } : {}),
    ...(filters.brand ? { brand: { slug: filters.brand } } : {}),
    ...(filters.availability ? { availability: filters.availability } : {}),
    ...(filters.featured ? { isFeatured: true } : {}),
    ...(filters.minPrice || filters.maxPrice
      ? {
          priceCents: {
            ...(filters.minPrice ? { gte: filters.minPrice * 100 } : {}),
            ...(filters.maxPrice ? { lte: filters.maxPrice * 100 } : {}),
          },
        }
      : {}),
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q, mode: "insensitive" } },
            { sku: { contains: filters.q, mode: "insensitive" } },
            { shortDescription: { contains: filters.q, mode: "insensitive" } },
            { brand: { is: { name: { contains: filters.q, mode: "insensitive" } } } },
            { category: { is: { name: { contains: filters.q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: PRODUCT_CARD_SELECT,
      orderBy: orderBy(filters.sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: true,
      brand: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { isDefault: "desc" } },
      supplier: { select: { name: true, country: true, status: true } },
      inventory: { include: { warehouse: true } },
      lots: { where: { quantity: { gt: 0 } }, orderBy: { expiresAt: "asc" }, take: 5 },
    },
  });
}

export async function getRelatedProducts(productId: string, categoryId: string, limit = 4) {
  return prisma.product.findMany({
    where: { isActive: true, categoryId, id: { not: productId } },
    select: PRODUCT_CARD_SELECT,
    take: limit,
    orderBy: { isFeatured: "desc" },
  });
}

export async function getCategories(division?: Division) {
  return prisma.category.findMany({
    where: { isActive: true, ...(division ? { division } : {}) },
    orderBy: [{ division: "asc" }, { sortOrder: "asc" }],
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
}

export async function getBrands() {
  return prisma.brand.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
}

export async function getBrandBySlug(slug: string) {
  return prisma.brand.findUnique({
    where: { slug },
    include: {
      products: {
        where: { isActive: true },
        select: PRODUCT_CARD_SELECT,
        take: 24,
      },
    },
  });
}

export async function getFeaturedProducts(limit = 6) {
  return prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    select: PRODUCT_CARD_SELECT,
    take: limit,
    orderBy: { updatedAt: "desc" },
  });
}

export async function getCatalogStats() {
  const [products, appliances, foods, brands, categories] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: true, division: "APPLIANCE" } }),
    prisma.product.count({ where: { isActive: true, division: "FOOD" } }),
    prisma.brand.count({ where: { isActive: true } }),
    prisma.category.count({ where: { isActive: true } }),
  ]);
  return { products, appliances, foods, brands, categories };
}

/** Búsqueda predictiva ligera para el header (máx. 6 resultados). */
export async function quickSearch(term: string, limit = 6) {
  const q = term.trim();
  if (q.length < 2) return [];
  return prisma.product.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { brand: { is: { name: { contains: q, mode: "insensitive" } } } },
      ],
    },
    select: { id: true, slug: true, name: true, sku: true, division: true },
    take: limit,
  });
}
