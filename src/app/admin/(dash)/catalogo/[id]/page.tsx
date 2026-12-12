import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { ProductImages } from "@/components/admin/product-images";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteProductAction } from "@/app/admin/actions";
import { db, schema } from "@/lib/db";
import { toProductFormValues } from "@/lib/catalog-form";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("catalog:read");
  const { id } = await params;
  const [product] = await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1);
  if (!product) notFound();
  const categories = await db.select().from(schema.categories).where(eq(schema.categories.isActive, true)).orderBy(asc(schema.categories.name));
  const brands = await db.select().from(schema.brands).where(eq(schema.brands.isActive, true)).orderBy(asc(schema.brands.name));
  const images = await db.select().from(schema.productImages).where(eq(schema.productImages.productId, product.id)).orderBy(asc(schema.productImages.sortOrder));

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/catalogo" className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-silver-600 hover:text-navy-900"><ArrowLeft className="h-3.5 w-3.5" /> Volver</Link>
        <Link href={`/productos/${product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-electric-700">Ver ficha pública <ExternalLink className="h-3.5 w-3.5" /></Link>
      </div>
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">{product.name}</h1>
        <p className="mt-1 font-mono text-[0.75rem] text-silver-500">{product.sku} · {product.slug}</p>
      </div>
      <ProductForm
        key={product.id}
        categories={categories.map((c) => ({ id: c.id, name: c.name, division: c.division }))}
        brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        product={toProductFormValues(product)}
      />
      <ProductImages productId={product.id} images={images} />
      <div className="rounded-xl border border-red-200 bg-red-50/60 p-5">
        <h2 className="text-[0.9375rem] font-semibold text-red-800">Zona de riesgo</h2>
        <p className="mt-1 text-[0.8125rem] text-red-700">Eliminar es permanente. Si tiene historial, se archiva.</p>
        <form action={deleteProductAction} className="mt-3">
          <input type="hidden" name="id" value={product.id} />
          <ConfirmSubmit message={`¿Eliminar "${product.name}"?`}>Eliminar producto</ConfirmSubmit>
        </form>
      </div>
    </div>
  );
}
