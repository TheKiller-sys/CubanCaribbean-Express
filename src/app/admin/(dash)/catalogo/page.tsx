import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Pencil, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteProductAction, toggleProductAction } from "@/app/admin/actions";
import { AVAILABILITY_LABEL, AVAILABILITY_TONE, DIVISION_LABEL } from "@/lib/constants";
import { db, schema } from "@/lib/db";
import { buildQueryString, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | string[] | undefined>>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function noticeText(notice: string | undefined, n: string | undefined) {
  switch (notice) {
    case "created": return { tone: "ok" as const, text: "Producto creado." };
    case "updated": return { tone: "ok" as const, text: "Producto actualizado." };
    case "deleted": return { tone: "ok" as const, text: "Producto eliminado del catálogo." };
    case "archived": return { tone: "warn" as const, text: n && n !== "0" ? `Tiene ${n} referencias: se archivó.` : "Archivado." };
    case "notfound": return { tone: "error" as const, text: "El producto ya no existe." };
    default: return null;
  }
}

export default async function AdminCatalogPage({ searchParams }: { searchParams: SP }) {
  await requirePermission("catalog:read");
  const sp = await searchParams;
  const page = Math.max(Number(first(sp.page) ?? 1) || 1, 1);
  const q = first(sp.q) ?? "";
  const notice = noticeText(first(sp.notice), first(sp.n));
  const perPage = 20;

  const where = q ? sql`(lower(${schema.products.name}) like ${`%${q.toLowerCase()}%`} OR lower(${schema.products.sku}) like ${`%${q.toLowerCase()}%`})` : undefined;
  const items = await db.select().from(schema.products).where(where).orderBy(desc(schema.products.isActive), desc(schema.products.updatedAt)).limit(perPage).offset((page - 1) * perPage);
  const totalRows = await db.select().from(schema.products).where(where);
  const total = totalRows.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Catálogo</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">{total} producto{total === 1 ? "" : "s"} · incluye inactivos</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Buscar por nombre o SKU…" className="h-10 w-56 rounded-md border border-silver-300 px-3 text-[0.8125rem]" />
            <button type="submit" className="h-10 rounded-md border border-silver-300 px-4 text-[0.8125rem] font-medium">Buscar</button>
          </form>
          <Link href="/admin/categorias" className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem]">Categorías</Link>
          <Link href="/admin/marcas" className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem]">Marcas</Link>
          <Link href="/admin/catalogo/nuevo" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-navy-900 px-4 text-[0.8125rem] text-white">
            <Plus className="h-3.5 w-3.5" /> Nuevo producto
          </Link>
        </div>
      </div>
      {notice && <p className={notice.tone === "ok" ? "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[0.8125rem] text-emerald-800" : notice.tone === "warn" ? "rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[0.8125rem] text-amber-800" : "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[0.8125rem] text-red-800"}>{notice.text}</p>}
      {items.length === 0 ? (
        <EmptyState title={q ? "Sin resultados" : "Sin productos"} description={q ? `No hay coincidencias para "${q}".` : "Crea el primer producto."} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead><TR><TH>Producto</TH><TH>División</TH><TH>Precio</TH><TH>Disponibilidad</TH><TH>Estado</TH><TH className="text-right">Acciones</TH></TR></THead>
            <TBody>
              {items.map((product) => (
                <TR key={product.id}>
                  <TD>
                    <span className="font-medium text-navy-900">{product.name}</span>
                    <span className="ml-2 font-mono text-[0.625rem] text-silver-500">{product.sku}</span>
                  </TD>
                  <TD className="text-silver-600">{DIVISION_LABEL[product.division]}</TD>
                  <TD>{product.isQuoteOnly ? "Cotización" : formatMoney(product.priceCents)}</TD>
                  <TD><Badge tone={AVAILABILITY_TONE[product.availability]}>{AVAILABILITY_LABEL[product.availability]}</Badge></TD>
                  <TD><span className={product.isActive ? "text-[0.6875rem] font-medium text-emerald-700" : "text-[0.6875rem] font-medium text-silver-500"}>{product.isActive ? "Activo" : "Inactivo"}</span></TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/catalogo/${product.id}`} className="inline-flex items-center gap-1 rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem]"><Pencil className="h-3 w-3" /> Editar</Link>
                      <form action={toggleProductAction}><input type="hidden" name="id" value={product.id} /><button type="submit" className="rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem]">{product.isActive ? "Desactivar" : "Activar"}</button></form>
                      <form action={deleteProductAction}><input type="hidden" name="id" value={product.id} /><ConfirmSubmit message={`¿Eliminar "${product.name}"?`}>Eliminar</ConfirmSubmit></form>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} buildHref={(p) => `/admin/catalogo${buildQueryString({ q: q || undefined, page: p })}`} />
    </div>
  );
}
