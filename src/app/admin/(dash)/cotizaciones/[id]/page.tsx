import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Printer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { QuotationEditor } from "@/components/admin/quotation-editor";
import { QUOTATION_STATUS_LABEL, QUOTATION_STATUS_TONE, QUOTATION_TRANSITIONS } from "@/lib/constants";
import { getQuotationDetail } from "@/lib/services/quotations";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function QuotationDetailPage({ params }: { params: Params }) {
  await requirePermission("quotations:read");
  const { id } = await params;
  const quotation = await getQuotationDetail(id);
  if (!quotation) notFound();

  const nextStatuses = QUOTATION_TRANSITIONS[quotation.status] ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/cotizaciones" className="text-[0.75rem] text-silver-500 hover:text-navy-900">
            ← Cotizaciones
          </Link>
          <h1 className="mt-1 font-mono text-xl font-semibold text-navy-900">{quotation.reference}</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">
            {quotation.customerName} · {quotation.email} · v{quotation.version}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={QUOTATION_STATUS_TONE[quotation.status]}>
            {QUOTATION_STATUS_LABEL[quotation.status]}
          </Badge>
          <a
            href={`/api/quotations/${quotation.id}/pdf`}
            className="inline-flex items-center gap-1.5 rounded-md border border-silver-300 bg-white px-3 py-1.5 text-[0.75rem] font-medium text-navy-800 hover:bg-silver-50"
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </a>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Líneas de la cotización" description="Precios editables en USD por unidad" />
            <Table>
              <THead>
                <TR>
                  <TH>Producto</TH>
                  <TH>SKU</TH>
                  <TH className="text-right">Cant.</TH>
                  <TH className="text-right">P. unitario</TH>
                  <TH className="text-right">Total</TH>
                </TR>
              </THead>
              <TBody>
                {quotation.items.map((item) => (
                  <TR key={item.id}>
                    <TD>
                      <p className="font-medium text-navy-900">{item.description}</p>
                      {item.product && (
                        <Link
                          href={`/productos/${item.product.slug}`}
                          target="_blank"
                          className="text-[0.6875rem] text-electric-700 hover:underline"
                        >
                          Ver ficha pública
                        </Link>
                      )}
                    </TD>
                    <TD className="font-mono text-[0.6875rem]">{item.sku ?? "—"}</TD>
                    <TD className="text-right">{item.quantity}</TD>
                    <TD className="text-right">{formatMoney(item.unitPriceCents, quotation.currency)}</TD>
                    <TD className="text-right font-medium">
                      {formatMoney(item.lineTotalCents, quotation.currency)}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <CardBody className="border-t border-silver-200">
              <dl className="ml-auto max-w-xs space-y-1.5 text-[0.8125rem]">
                <div className="flex justify-between">
                  <dt className="text-silver-600">Subtotal</dt>
                  <dd>{formatMoney(quotation.subtotalCents, quotation.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-silver-600">Impuestos</dt>
                  <dd>{formatMoney(quotation.taxCents, quotation.currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-silver-600">Flete</dt>
                  <dd>{formatMoney(quotation.shippingCents, quotation.currency)}</dd>
                </div>
                <div className="flex justify-between border-t border-silver-200 pt-1.5 text-[0.9375rem] font-semibold">
                  <dt>Total</dt>
                  <dd>{formatMoney(quotation.totalCents, quotation.currency)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Trazabilidad" description="Historial de cambios de estado" />
            <CardBody>
              <ol className="space-y-3">
                {quotation.events.map((event) => (
                  <li key={event.id} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric-500" />
                    <div>
                      <p className="text-[0.8125rem] text-navy-800">
                        {event.fromStatus ? `${QUOTATION_STATUS_LABEL[event.fromStatus]} → ` : ""}
                        <span className="font-medium">{QUOTATION_STATUS_LABEL[event.toStatus]}</span>
                      </p>
                      <p className="text-[0.6875rem] text-silver-500">
                        {formatDateTime(event.createdAt)}
                        {event.user ? ` · ${event.user.name}` : " · sistema"}
                        {event.note ? ` · ${event.note}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Datos del cliente" />
            <CardBody className="space-y-2 text-[0.8125rem]">
              <Row label="Nombre" value={quotation.customerName} />
              <Row label="Empresa" value={quotation.companyName ?? "—"} />
              <Row label="Email" value={quotation.email} />
              <Row label="Teléfono" value={quotation.phone ?? "—"} />
              <Row label="Tipo" value={quotation.customerType} />
              <Row label="Destino" value={quotation.destination ?? "—"} />
              <Row label="Creada" value={formatDateTime(quotation.createdAt)} />
              <Row label="Responsable" value={quotation.assignedTo?.name ?? "Sin asignar"} />
              {quotation.comments && (
                <div className="border-t border-silver-100 pt-2">
                  <p className="text-[0.6875rem] uppercase tracking-[0.1em] text-silver-500">
                    Comentarios
                  </p>
                  <p className="mt-1 text-silver-700">{quotation.comments}</p>
                </div>
              )}
            </CardBody>
          </Card>

          <QuotationEditor
            quotationId={quotation.id}
            currentStatus={quotation.status}
            nextStatuses={nextStatuses}
            items={quotation.items.map((item) => ({
              id: item.id,
              description: item.description,
              quantity: item.quantity,
              unitPriceCents: item.unitPriceCents,
            }))}
            internalNotes={quotation.internalNotes ?? ""}
            currency={quotation.currency}
            shippingCents={quotation.shippingCents}
            hasOrder={quotation.orders.length > 0}
          />

          <Card>
            <CardHeader title="Impresión" description="Documento comercial" />
            <CardBody>
              <a
                href={`/api/quotations/${quotation.id}/pdf`}
                className="flex items-center justify-center gap-2 rounded-md border border-silver-300 px-3 py-2 text-[0.8125rem] font-medium text-navy-800 hover:bg-silver-50"
              >
                <Printer className="h-3.5 w-3.5" /> Generar PDF de cotización
              </a>
              <p className="mt-2 text-[0.6875rem] text-silver-500">
                El PDF se genera en servidor con los datos persistidos. No incluye notas internas.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-silver-500">{label}</span>
      <span className="text-right font-medium text-navy-900">{value}</span>
    </div>
  );
}
