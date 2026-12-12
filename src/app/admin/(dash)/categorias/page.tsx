import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { Pencil, Plus } from "lucide-react";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteCategoryAction, toggleCategoryAction } from "@/app/admin/actions";
import { DIVISION_LABEL } from "@/lib/constants";
import { db, schema } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminCategoriesPage({ searchParams }: { searchParams: SP }) {
  await requirePermission("catalog:read");
  const sp = await searchParams;
  const notice = first(sp.notice);
  const categories = await db.select().from(schema.categories).orderBy(asc(schema.categories.division), asc(schema.categories.sortOrder), asc(schema.categories.name));
  const counts = await db.select({ categoryId: schema.products.categoryId, c: count() }).from(schema.products).groupBy(schema.products.categoryId);
  const map = new Map(counts.map((r) => [r.categoryId, r.c]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Categorías</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">{categories.length} categoría{categories.length === 1 ? "" : "s"} · alimentan los filtros del catálogo</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/catalogo" className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem]">Volver al catálogo</Link>
          <Link href="/admin/categorias/nuevo" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-navy-900 px-4 text-[0.8125rem] text-white"><Plus className="h-3.5 w-3.5" /> Nueva categoría</Link>
        </div>
      </div>
      {notice && <p className="rounded-lg border border-silver-200 bg-silver-50 px-4 py-3 text-[0.8125rem] text-navy-800">Acción: {notice}</p>}
      {categories.length === 0 ? (
        <EmptyState title="Sin categorías" description="Sin categorías no se pueden crear productos." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead><TR><TH>Categoría</TH><TH>División</TH><TH>Productos</TH><TH>Orden</TH><TH>Estado</TH><TH className="text-right">Acciones</TH></TR></THead>
            <TBody>
              {categories.map((category) => (
                <TR key={category.id}>
                  <TD><span className="font-medium text-navy-900">{category.name}</span><span className="ml-2 font-mono text-[0.625rem] text-silver-500">{category.slug}</span></TD>
                  <TD className="text-silver-600">{DIVISION_LABEL[category.division]}</TD>
                  <TD className="text-silver-600">{map.get(category.id) ?? 0}</TD>
                  <TD className="text-silver-600">{category.sortOrder}</TD>
                  <TD><span className={category.isActive ? "text-[0.6875rem] font-medium text-emerald-700" : "text-[0.6875rem] font-medium text-silver-500"}>{category.isActive ? "Activa" : "Inactiva"}</span></TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/categorias/${category.id}`} className="inline-flex items-center gap-1 rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem]"><Pencil className="h-3 w-3" /> Editar</Link>
                      <form action={toggleCategoryAction}><input type="hidden" name="id" value={category.id} /><button type="submit" className="rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem]">{category.isActive ? "Desactivar" : "Activar"}</button></form>
                      <form action={deleteCategoryAction}><input type="hidden" name="id" value={category.id} /><ConfirmSubmit message={`¿Eliminar "${category.name}"?`}>Eliminar</ConfirmSubmit></form>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
