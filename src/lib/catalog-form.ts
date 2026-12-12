import type { Product } from "@prisma/client";

export type ProductFormValues = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  division: "APPLIANCE" | "FOOD";
  categoryId: string;
  brandId: string | null;
  model: string;
  shortDescription: string;
  description: string;
  priceCents: number | null;
  currency: string;
  isQuoteOnly: boolean;
  isFeatured: boolean;
  isActive: boolean;
  availability: string;
  voltage: string;
  frequency: string;
  warrantyMonths: number | null;
  originCountry: string;
  storageConditions: string;
  shelfLifeDays: number | null;
  unitsPerCase: number | null;
  netWeightGrams: number | null;
};

/** Traduce una fila de Prisma a los valores que espera el formulario. */
export function toProductFormValues(product: Product): ProductFormValues {
  return {
    id: product.id,
    sku: product.sku,
    slug: product.slug,
    name: product.name,
    division: product.division,
    categoryId: product.categoryId,
    brandId: product.brandId,
    model: product.model ?? "",
    shortDescription: product.shortDescription,
    description: product.description,
    priceCents: product.priceCents,
    currency: product.currency,
    isQuoteOnly: product.isQuoteOnly,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    availability: product.availability,
    voltage: product.voltage ?? "",
    frequency: product.frequency ?? "",
    warrantyMonths: product.warrantyMonths,
    originCountry: product.originCountry ?? "",
    storageConditions: product.storageConditions ?? "",
    shelfLifeDays: product.shelfLifeDays,
    unitsPerCase: product.unitsPerCase,
    netWeightGrams: product.netWeightGrams,
  };
}
