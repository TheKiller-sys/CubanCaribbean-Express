import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { QUOTATION_STATUS_LABEL, QUOTATION_STATUS_TONE } from "@/lib/constants";
import { listQuotations } from "@/lib/services/quotations";
import { buildQueryString, formatDateTime, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";
import type { QuotationStatus } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

const STATUSES: (QuotationStatus | "ALL")[] = [
  "ALL",
  "RECEIVED",
  "UNDER_REVIEW",
  "QUOTED",
  "NEGOTIATION",
  "ACCEPTED",
  "REJECTED",
  "CONVERTED",
];

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function QuotationsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission("quotations:read");
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? 1);
  const q = first(sp.q) ?? undefined;
  const status = first(sp.status) as QuotationStatus | "ALL" | undefined;

  const result = await listQuotations({
    page,
    q,
    status: status && status !== "ALL" ? status : undefined,
    perPage: 20,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Cotizaciones</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">
            {result.total} registro{result.total === 1 ? "" : "s"} · flujo con transiciones validadas en servidor
          </p>
        </div>
        <form className="flex gap-2">
          {status && status !== "ALL" && <input type="hidden" name="status" value={status} />}
          <input
            name="q"
            defaultValue={q}
            placeholder="Referencia, cliente o email…"
            className="h-10 w-64 rounded-md border border-silver-300 px-3 text-[0.8125rem] focus:border-electric-500 focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 rounded-md bg-navy-900 px-4 text-[0.8125rem] font-medium text-white hover:bg-navy-800"
          >
            Buscar
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((item) => {
          const active = (status ?? "ALL") === item;
          return (
            <Link
              key={item}
              href={`/admin/cotizaciones${buildQueryString({ status: item === "ALL" ? undefined : item, q })}`}
              className={
                active
                  ? "rounded-md bg-navy-900 px-3 py-1.5 text-[0.75rem] font-medium text-white"
                  : "rounded-md border border-silver-300 bg-white px-3 py-1.5 text-[0.75rem] text-navy-700 hover:bg-silver-50"
              }
            >
              {item === "ALL" ? "Todas" : QUOTATION_STATUS_LABEL[item]}
            </Link>
          );
        })}
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          title="Sin cotizaciones"
          description="Cuando un cliente envíe una solicitud desde el sitio, aparecerá aquí."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Referencia</TH>
                <TH>Cliente</TH>
                <TH>Destino</TH>
                <TH>Líneas</TH>
                <TH>Total</TH>
                <TH>Estado</TH>
                <TH>Creada</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {result.items.map((quotation) => (
                <TR key={quotation.id}>
                  <TD>
                    <Link
                      href={`/admin/cotizaciones/${quotation.id}`}
                      className="font-mono text-[0.75rem] font-medium text-electric-700 hover:underline"
                    >
                      {quotation.reference}
                    </Link>
                  </TD>
                  <TD>
                    <p className="font-medium text-navy-900">{quotation.customerName}</p>
                    <p className="text-[0.6875rem] text-silver-500">{quotation.email}</p>
                  </TD>
                  <TD className="text-silver-600">{quotation.destination ?? "—"}</TD>
                  <TD>{quotation._count.items}</TD>
                  <TD className="font-medium">{formatMoney(quotation.totalCents, quotation.currency)}</TD>
                  <TD>
                    <Badge tone={QUOTATION_STATUS_TONE[quotation.status]}>
                      {QUOTATION_STATUS_LABEL[quotation.status]}
                    </Badge>
                  </TD>
                  <TD className="whitespace-nowrap text-silver-500">
                    {formatDateTime(quotation.createdAt)}
                  </TD>
                  <TD>
                    <Link
                      href={`/admin/cotizaciones/${quotation.id}`}
                      className="text-[0.75rem] font-medium text-electric-700 hover:underline"
                    >
                      Abrir
                    </Link>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        buildHref={(p) => `/admin/cotizaciones${buildQueryString({ q, status, page: p })}`}
      />
    </div>
  );
}
