import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { db, schema } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requirePermission("catalog:write");
  const categories = await db.select().from(schema.categories).where(eq(schema.categories.isActive, true)).orderBy(asc(schema.categories.name));
  const brands = await db.select().from(schema.brands).where(eq(schema.brands.isActive, true)).orderBy(asc(schema.brands.name));

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin/catalogo" className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-silver-600 hover:text-navy-900"><ArrowLeft className="h-3.5 w-3.5" /> Volver al catálogo</Link>
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Nuevo producto</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">Al crearlo se genera su ficha pública y su registro de inventario.</p>
      </div>
      {categories.length === 0 ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[0.8125rem] text-amber-800">No hay categorías activas. <Link href="/admin/categorias/nuevo" className="underline">Crea una</Link> antes.</p>
      ) : (
        <ProductForm
          categories={categories.map((c) => ({ id: c.id, name: c.name, division: c.division }))}
          brands={brands.map((b) => ({ id: b.id, name: b.name }))}
        />
      )}
    </div>
  );
}
