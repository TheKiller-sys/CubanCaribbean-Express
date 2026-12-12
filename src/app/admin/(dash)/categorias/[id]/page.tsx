import Link from "next/link";
import { notFound } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { TaxonomyForm } from "@/components/admin/taxonomy-form";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteCategoryAction } from "@/app/admin/actions";
import { db, schema } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("catalog:read");
  const { id } = await params;
  const [category] = await db.select().from(schema.categories).where(eq(schema.categories.id, id)).limit(1);
  if (!category) notFound();
  const [cnt] = await db.select({ c: count() }).from(schema.products).where(eq(schema.products.categoryId, category.id));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/admin/categorias" className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-silver-600 hover:text-navy-900"><ArrowLeft className="h-3.5 w-3.5" /> Volver</Link>
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">{category.name}</h1>
        <p className="mt-1 font-mono text-[0.75rem] text-silver-500">{category.slug} · {cnt.c} producto(s)</p>
      </div>
      <TaxonomyForm kind="category" item={{ id: category.id, name: category.name, slug: category.slug, division: category.division, description: category.description, sortOrder: category.sortOrder, isActive: category.isActive }} />
      <div className="rounded-xl border border-red-200 bg-red-50/60 p-5">
        <h2 className="text-[0.9375rem] font-semibold text-red-800">Zona de riesgo</h2>
        <p className="mt-1 text-[0.8125rem] text-red-700">{cnt.c > 0 ? `Tiene ${cnt.c} producto(s). Reasígnalos o desactívala.` : "Eliminar es permanente."}</p>
        <form action={deleteCategoryAction} className="mt-3"><input type="hidden" name="id" value={category.id} /><ConfirmSubmit message={`¿Eliminar "${category.name}"?`}>Eliminar</ConfirmSubmit></form>
      </div>
    </div>
  );
}
