import Link from "next/link";
import { asc, count, desc } from "drizzle-orm";
import { Pencil, Plus } from "lucide-react";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteBrandAction, toggleBrandAction } from "@/app/admin/actions";
import { db, schema } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminBrandsPage() {
  await requirePermission("catalog:read");
  const brands = await db.select().from(schema.brands).orderBy(desc(schema.brands.isActive), asc(schema.brands.name));
  const counts = await db.select({ brandId: schema.products.brandId, c: count() }).from(schema.products).groupBy(schema.products.brandId);
  const map = new Map(counts.map((r) => [r.brandId!, r.c]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Marcas</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">{brands.length} marca{brands.length === 1 ? "" : "s"}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/catalogo" className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem]">Volver</Link>
          <Link href="/admin/marcas/nuevo" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-navy-900 px-4 text-[0.8125rem] text-white"><Plus className="h-3.5 w-3.5" /> Nueva marca</Link>
        </div>
      </div>
      {brands.length === 0 ? <EmptyState title="Sin marcas" /> : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead><TR><TH>Marca</TH><TH>País</TH><TH>Productos</TH><TH>Estado</TH><TH className="text-right">Acciones</TH></TR></THead>
            <TBody>
              {brands.map((brand) => (
                <TR key={brand.id}>
                  <TD><span className="font-medium text-navy-900">{brand.name}</span><span className="ml-2 font-mono text-[0.625rem] text-silver-500">{brand.slug}</span></TD>
                  <TD className="text-silver-600">{brand.country ?? "—"}</TD>
                  <TD className="text-silver-600">{map.get(brand.id) ?? 0}</TD>
                  <TD><span className={brand.isActive ? "text-[0.6875rem] font-medium text-emerald-700" : "text-[0.6875rem] font-medium text-silver-500"}>{brand.isActive ? "Activa" : "Inactiva"}</span></TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/marcas/${brand.id}`} className="inline-flex items-center gap-1 rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem]"><Pencil className="h-3 w-3" /> Editar</Link>
                      <form action={toggleBrandAction}><input type="hidden" name="id" value={brand.id} /><button type="submit" className="rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem]">{brand.isActive ? "Desactivar" : "Activar"}</button></form>
                      <form action={deleteBrandAction}><input type="hidden" name="id" value={brand.id} /><ConfirmSubmit message={`¿Eliminar "${brand.name}"?`}>Eliminar</ConfirmSubmit></form>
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
