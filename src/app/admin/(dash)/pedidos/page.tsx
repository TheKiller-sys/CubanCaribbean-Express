import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmado",
  IN_PRODUCTION: "En producción",
  IN_TRANSIT: "En tránsito",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

export default async function OrdersPage() {
  await requirePermission("orders:read");

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      customer: { select: { name: true, code: true } },
      quotation: { select: { reference: true } },
      _count: { select: { items: true } },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Pedidos</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Los pedidos se crean desde una cotización aceptada. No se crean manualmente para evitar
          inconsistencias comerciales.
        </p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="Sin pedidos"
          description="Acepta una cotización y conviértela en pedido desde su ficha."
          action={
            <Link href="/admin/cotizaciones" className="text-[0.8125rem] font-medium text-electric-700">
              Ir a cotizaciones →
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Referencia</TH>
                <TH>Cliente</TH>
                <TH>Cotización</TH>
                <TH>Líneas</TH>
                <TH>Total</TH>
                <TH>Estado</TH>
                <TH>Creado</TH>
              </TR>
            </THead>
            <TBody>
              {orders.map((order) => (
                <TR key={order.id}>
                  <TD className="font-mono text-[0.75rem] font-medium">{order.reference}</TD>
                  <TD>
                    <p className="font-medium text-navy-900">{order.customer.name}</p>
                    <p className="text-[0.625rem] text-silver-500">{order.customer.code}</p>
                  </TD>
                  <TD className="text-silver-600">{order.quotation?.reference ?? "—"}</TD>
                  <TD>{order._count.items}</TD>
                  <TD className="font-medium">{formatMoney(order.totalCents, order.currency)}</TD>
                  <TD>
                    <Badge tone={order.status === "DELIVERED" ? "success" : "brand"}>
                      {STATUS_LABEL[order.status] ?? order.status}
                    </Badge>
                  </TD>
                  <TD className="whitespace-nowrap text-silver-500">{formatDateTime(order.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
