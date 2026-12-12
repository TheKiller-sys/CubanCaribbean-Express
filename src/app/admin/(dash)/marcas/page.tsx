import Link from "next/link";
import { Pencil, Plus } from "lucide-react";

import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteBrandAction, toggleBrandAction } from "@/app/admin/actions";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function noticeText(notice: string | undefined, n: string | undefined) {
  switch (notice) {
    case "created":
      return { tone: "ok" as const, text: "Marca creada." };
    case "updated":
      return { tone: "ok" as const, text: "Marca actualizada." };
    case "deleted":
      return { tone: "ok" as const, text: "Marca eliminada." };
    case "in-use":
      return {
        tone: "warn" as const,
        text: `No se puede eliminar: tiene ${n ?? "varios"} producto(s) asociado(s). Cámbiales la marca o desactívala.`,
      };
    case "failed":
      return { tone: "error" as const, text: "No se pudo eliminar la marca." };
    case "notfound":
      return { tone: "error" as const, text: "La marca ya no existe." };
    default:
      return null;
  }
}

export default async function AdminBrandsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission("catalog:read");
  const sp = await searchParams;
  const notice = noticeText(first(sp.notice), first(sp.n));

  const brands = await prisma.brand.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Marcas</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">
            {brands.length} marca{brands.length === 1 ? "" : "s"} · se muestran en /marcas y en los filtros
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/catalogo"
            className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem] font-medium text-navy-800 hover:bg-silver-50"
          >
            Volver al catálogo
          </Link>
          <Link
            href="/admin/marcas/nuevo"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-navy-900 px-4 text-[0.8125rem] font-medium text-white hover:bg-navy-800"
          >
            <Plus className="h-3.5 w-3.5" /> Nueva marca
          </Link>
        </div>
      </div>

      {notice && (
        <p
          className={
            notice.tone === "ok"
              ? "rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[0.8125rem] text-emerald-800"
              : notice.tone === "warn"
                ? "rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[0.8125rem] text-amber-800"
                : "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[0.8125rem] text-red-800"
          }
        >
          {notice.text}
        </p>
      )}

      {brands.length === 0 ? (
        <EmptyState title="Sin marcas" description="Crea la primera marca del catálogo." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Marca</TH>
                <TH>País</TH>
                <TH>Productos</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {brands.map((brand) => (
                <TR key={brand.id}>
                  <TD>
                    <span className="font-medium text-navy-900">{brand.name}</span>
                    <span className="ml-2 font-mono text-[0.625rem] text-silver-500">{brand.slug}</span>
                  </TD>
                  <TD className="text-silver-600">{brand.country ?? "—"}</TD>
                  <TD className="text-silver-600">{brand._count.products}</TD>
                  <TD>
                    <span
                      className={
                        brand.isActive
                          ? "text-[0.6875rem] font-medium text-emerald-700"
                          : "text-[0.6875rem] font-medium text-silver-500"
                      }
                    >
                      {brand.isActive ? "Activa" : "Inactiva"}
                    </span>
                  </TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/marcas/${brand.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem] font-medium text-navy-800 hover:bg-silver-50"
                      >
                        <Pencil className="h-3 w-3" /> Editar
                      </Link>
                      <form action={toggleBrandAction}>
                        <input type="hidden" name="id" value={brand.id} />
                        <button
                          type="submit"
                          className="rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem] font-medium text-silver-700 hover:bg-silver-50"
                        >
                          {brand.isActive ? "Desactivar" : "Activar"}
                        </button>
                      </form>
                      <form action={deleteBrandAction}>
                        <input type="hidden" name="id" value={brand.id} />
                        <ConfirmSubmit
                          message={`¿Eliminar la marca «${brand.name}»? Solo es posible si no tiene productos.`}
                        >
                          Eliminar
                        </ConfirmSubmit>
                      </form>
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
