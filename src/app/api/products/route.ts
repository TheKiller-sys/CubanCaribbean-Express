import { NextResponse } from "next/server";
import { listProducts } from "@/lib/services/catalog";
import type { Availability, Division } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page") ?? 1);
  const perPage = Math.min(Number(url.searchParams.get("perPage") ?? 12), 48);
  const result = await listProducts({
    q: url.searchParams.get("q") ?? undefined,
    division: (url.searchParams.get("division") as Division | null) ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    brand: url.searchParams.get("brand") ?? undefined,
    availability: (url.searchParams.get("availability") as Availability | null) ?? undefined,
    page: Number.isFinite(page) ? page : 1,
    perPage: Number.isFinite(perPage) ? perPage : 12,
    sort: "relevance",
  });
  return NextResponse.json({
    data: result.items.map((i) => ({
      id: i.id, slug: i.slug, sku: i.sku, name: i.name,
      description: i.shortDescription, division: i.division, availability: i.availability,
      price: i.isQuoteOnly ? null : (i.priceCents ?? null) !== null ? (i.priceCents as number) / 100 : null,
      currency: i.currency, quoteOnly: i.isQuoteOnly,
      category: i.category?.name ?? null, brand: i.brand?.name ?? null,
      image: null,
    })),
    meta: { page: result.page, perPage: result.perPage, total: result.total, totalPages: result.totalPages },
  }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
