import type { products } from "@/lib/db/schema";

type Row = typeof products.$inferSelect;

export type ProductFormValues = {
  id: string; sku: string; slug: string; name: string;
  division: "APPLIANCE" | "FOOD"; categoryId: string; brandId: string | null;
  model: string; shortDescription: string; description: string;
  priceCents: number | null; currency: string;
  isQuoteOnly: boolean; isFeatured: boolean; isActive: boolean;
  availability: string; voltage: string; frequency: string;
  warrantyMonths: number | null; originCountry: string;
  storageConditions: string; shelfLifeDays: number | null;
  unitsPerCase: number | null; netWeightGrams: number | null;
};

export function toProductFormValues(p: Row): ProductFormValues {
  return {
    id: p.id, sku: p.sku, slug: p.slug, name: p.name, division: p.division,
    categoryId: p.categoryId, brandId: p.brandId,
    model: p.model ?? "", shortDescription: p.shortDescription, description: p.description,
    priceCents: p.priceCents, currency: p.currency,
    isQuoteOnly: p.isQuoteOnly, isFeatured: p.isFeatured, isActive: p.isActive,
    availability: p.availability, voltage: p.voltage ?? "", frequency: p.frequency ?? "",
    warrantyMonths: p.warrantyMonths, originCountry: p.originCountry ?? "",
    storageConditions: p.storageConditions ?? "", shelfLifeDays: p.shelfLifeDays,
    unitsPerCase: p.unitsPerCase, netWeightGrams: p.netWeightGrams,
  };
}
