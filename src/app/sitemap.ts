import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/empresa",
    "/catalogo",
    "/electrodomesticos",
    "/alimentos",
    "/logistica",
    "/proveedores",
    "/cobertura",
    "/cotizacion",
    "/noticias",
    "/contacto",
    "/preguntas-frecuentes",
    "/privacidad",
    "/terminos",
  ].map((route) => ({
    url: `${env.appUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: (route === "" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority: route === "" ? 1 : 0.7,
  }));

  try {
    const [products, brands, articles] = await Promise.all([
      prisma.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      prisma.brand.findMany({ where: { isActive: true }, select: { slug: true } }),
      prisma.article.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    return [
      ...staticRoutes,
      ...products.map((p) => ({
        url: `${env.appUrl}/productos/${p.slug}`,
        lastModified: p.updatedAt,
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
        lastModified: a.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
