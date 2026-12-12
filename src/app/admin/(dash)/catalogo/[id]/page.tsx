import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { ProductForm } from "@/components/admin/product-form";
import { ProductImages } from "@/components/admin/product-images";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteProductAction } from "@/app/admin/actions";
import { getCategories } from "@/lib/services/catalog";
import { prisma } from "@/lib/db";
import { toProductFormValues } from "@/lib/catalog-form";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("catalog:read");
  const { id } = await params;

  const [product, categories, brands] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: {
          select: { id: true, url: true, alt: true, isPrimary: true },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        },
      },
    }),
    getCategories(),
    prisma.brand.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/catalogo"
          className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-silver-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver al catálogo
        </Link>
        <Link
          href={`/productos/${product.slug}`}
          target="_blank"
          className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-electric-700 hover:underline"
        >
          Ver ficha pública <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">{product.name}</h1>
        <p className="mt-1 font-mono text-[0.75rem] text-silver-500">
          {product.sku} · {product.slug}
        </p>
      </div>

      <ProductForm
        key={product.id}
        categories={categories.map((c) => ({ id: c.id, name: c.name, division: c.division }))}
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        product={toProductFormValues(product)}
      />

      <ProductImages productId={product.id} images={product.images} />

      <div className="rounded-xl border border-red-200 bg-red-50/60 p-5">
        <h2 className="text-[0.9375rem] font-semibold text-red-800">Zona de riesgo</h2>
        <p className="mt-1 text-[0.8125rem] text-red-700">
          Eliminar es permanente. Si el producto aparece en cotizaciones o pedidos, el sistema lo
          archiva (inactivo) para no romper el historial comercial.
        </p>
        <form action={deleteProductAction} className="mt-3">
          <input type="hidden" name="id" value={product.id} />
          <ConfirmSubmit
            className="border-red-300 bg-white px-3 py-1.5 text-[0.75rem]"
            message={`¿Eliminar «${product.name}»? Esta acción no se puede deshacer.`}
          >
            Eliminar producto
          </ConfirmSubmit>
        </form>
      </div>
    </div>
  );
}
