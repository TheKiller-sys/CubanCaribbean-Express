import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "", "/empresa", "/catalogo", "/electrodomesticos", "/alimentos", "/logistica",
    "/proveedores", "/cobertura", "/cotizacion", "/noticias", "/contacto",
    "/preguntas-frecuentes", "/privacidad", "/terminos",
  ].map((route) => ({
    url: `${env.appUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: (route === "" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority: route === "" ? 1 : 0.7,
  }));

  try {
    const products = await db.select({ slug: schema.products.slug, updatedAt: schema.products.updatedAt })
      .from(schema.products).where(eq(schema.products.isActive, true));
    const brands = await db.select({ slug: schema.brands.slug })
      .from(schema.brands).where(eq(schema.brands.isActive, true));
    const articles = await db.select({ slug: schema.articles.slug, updatedAt: schema.articles.updatedAt })
      .from(schema.articles).where(eq(schema.articles.status, "PUBLISHED"));

    return [
      ...staticRoutes,
      ...products.map((p) => ({
        url: `${env.appUrl}/productos/${p.slug}`,
        lastModified: p.updatedAt ?? new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...brands.map((b) => ({
        url: `${env.appUrl}/marcas/${b.slug}`,
        changeFrequency: "monthly" as const,
        priority: 0.5,
      })),
      ...articles.map((a) => ({
        url: `${env.appUrl}/noticias/${a.slug}`,
        lastModified: a.updatedAt ?? new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
