import Link from "next/link";
import { Pencil, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteProductAction, toggleProductAction } from "@/app/admin/actions";
import { AVAILABILITY_LABEL, AVAILABILITY_TONE, DIVISION_LABEL } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { buildQueryString, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function noticeText(notice: string | undefined, n: string | undefined) {
  switch (notice) {
    case "created":
      return { tone: "ok" as const, text: "Producto creado." };
    case "updated":
      return { tone: "ok" as const, text: "Producto actualizado." };
    case "deleted":
      return { tone: "ok" as const, text: "Producto eliminado del catálogo." };
    case "archived":
      return {
        tone: "warn" as const,
        text: n && n !== "0"
          ? `El producto tiene ${n} referencia(s) en cotizaciones o pedidos, así que no se borró: se archivó (inactivo). El historial comercial queda intacto.`
          : "El producto se archivó (inactivo) en lugar de borrarse.",
      };
    case "notfound":
      return { tone: "error" as const, text: "El producto ya no existe." };
    default:
      return null;
  }
}

export default async function AdminCatalogPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission("catalog:read");
  const sp = await searchParams;
  const page = Math.max(Number(first(sp.page) ?? 1) || 1, 1);
  const q = first(sp.q) ?? "";
  const notice = noticeText(first(sp.notice), first(sp.n));
  const perPage = 20;

  const where: Prisma.ProductWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        name: true,
        sku: true,
        division: true,
        priceCents: true,
        currency: true,
        isQuoteOnly: true,
        isActive: true,
        availability: true,
      },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Catálogo</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">
            {total} producto{total === 1 ? "" : "s"} · incluye inactivos · los cambios se reflejan en el sitio público
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form className="flex gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por nombre o SKU…"
              className="h-10 w-56 rounded-md border border-silver-300 px-3 text-[0.8125rem] focus:border-electric-500 focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-md border border-silver-300 px-4 text-[0.8125rem] font-medium text-navy-800 hover:bg-silver-50"
            >
              Buscar
            </button>
          </form>
          <Link
            href="/admin/categorias"
            className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem] font-medium text-navy-800 hover:bg-silver-50"
          >
            Categorías
          </Link>
          <Link
            href="/admin/marcas"
            className="inline-flex h-10 items-center rounded-md border border-silver-300 px-4 text-[0.8125rem] font-medium text-navy-800 hover:bg-silver-50"
          >
            Marcas
          </Link>
          <Link
            href="/admin/catalogo/nuevo"
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-navy-900 px-4 text-[0.8125rem] font-medium text-white hover:bg-navy-800"
          >
            <Plus className="h-3.5 w-3.5" /> Nuevo producto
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

      {items.length === 0 ? (
        <EmptyState
          title={q ? "Sin resultados" : "Sin productos"}
          description={q ? `No hay coincidencias para “${q}”.` : "Crea el primer producto del catálogo."}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Producto</TH>
                <TH>División</TH>
                <TH>Precio</TH>
                <TH>Disponibilidad</TH>
                <TH>Estado</TH>
                <TH className="text-right">Acciones</TH>
              </TR>
            </THead>
            <TBody>
              {items.map((product) => (
                <TR key={product.id}>
                  <TD>
                    <span className="font-medium text-navy-900">{product.name}</span>
                    <span className="ml-2 font-mono text-[0.625rem] text-silver-500">{product.sku}</span>
                  </TD>
                  <TD className="text-silver-600">{DIVISION_LABEL[product.division]}</TD>
                  <TD>{product.isQuoteOnly ? "Cotización" : formatMoney(product.priceCents)}</TD>
                  <TD>
                    <Badge tone={AVAILABILITY_TONE[product.availability]}>
                      {AVAILABILITY_LABEL[product.availability]}
                    </Badge>
                  </TD>
                  <TD>
                    <span
                      className={
                        product.isActive
                          ? "text-[0.6875rem] font-medium text-emerald-700"
                          : "text-[0.6875rem] font-medium text-silver-500"
                      }
                    >
                      {product.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </TD>
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/catalogo/${product.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem] font-medium text-navy-800 hover:bg-silver-50"
                      >
                        <Pencil className="h-3 w-3" /> Editar
                      </Link>
                      <form action={toggleProductAction}>
                        <input type="hidden" name="id" value={product.id} />
                        <button
                          type="submit"
                          className="rounded-md border border-silver-300 px-2.5 py-1 text-[0.6875rem] font-medium text-silver-700 hover:bg-silver-50"
                        >
                          {product.isActive ? "Desactivar" : "Activar"}
                        </button>
                      </form>
                      <form action={deleteProductAction}>
                        <input type="hidden" name="id" value={product.id} />
                        <ConfirmSubmit
                          message={`¿Eliminar «${product.name}»? Si tiene historial comercial se archivará en lugar de borrarse.`}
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

      <Pagination
        page={page}
        totalPages={totalPages}
        buildHref={(p) => `/admin/catalogo${buildQueryString({ q: q || undefined, page: p })}`}
      />
    </div>
  );
}
