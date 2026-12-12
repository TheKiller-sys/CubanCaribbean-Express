import { NextResponse } from "next/server";
import { listProducts } from "@/lib/services/catalog";
import type { Availability, Division } from "@prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * API pública de catálogo (solo lectura).
 * Nunca expone costes internos ni datos de proveedor.
 */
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

  return NextResponse.json(
    {
      data: result.items.map((item) => ({
        id: item.id,
        slug: item.slug,
        sku: item.sku,
        name: item.name,
        description: item.shortDescription,
        division: item.division,
        availability: item.availability,
        price: item.isQuoteOnly ? null : item.priceCents ? item.priceCents / 100 : null,
        currency: item.currency,
        quoteOnly: item.isQuoteOnly,
        category: item.category.name,
        brand: item.brand?.name ?? null,
        image: item.images[0]?.url ?? null,
      })),
      meta: {
        page: result.page,
        perPage: result.perPage,
        total: result.total,
        totalPages: result.totalPages,
      },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
