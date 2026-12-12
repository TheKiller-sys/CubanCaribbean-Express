import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db";
import { SHIPMENT_STATUS_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const TONE: Record<string, "brand" | "success" | "warning" | "danger" | "neutral" | "info"> = {
  PLANNED: "neutral",
  BOOKED: "info",
  IN_TRANSIT: "brand",
  AT_CUSTOMS: "warning",
  RECEIVED: "success",
  DISTRIBUTING: "info",
  DELIVERED: "success",
  INCIDENT: "danger",
  CANCELLED: "neutral",
};

export default async function ShipmentsPage() {
  await requirePermission("logistics:read");

  const shipments = await prisma.shipment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      supplier: { select: { name: true } },
      _count: { select: { documents: true, orders: true } },
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Envíos</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Los estados se actualizan manualmente a partir de información del transportista. No es
          rastreo satelital en vivo.
        </p>
      </div>

      {shipments.length === 0 ? (
        <EmptyState
          title="Sin envíos"
          description="Los embarques se registran cuando se confirma una orden de compra con el proveedor."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Referencia</TH>
                <TH>Proveedor</TH>
                <TH>Ruta</TH>
                <TH>ETD / ETA</TH>
                <TH className="text-right">Docs</TH>
                <TH className="text-right">Pedidos</TH>
                <TH>Estado</TH>
              </TR>
            </THead>
            <TBody>
              {shipments.map((shipment) => (
                <TR key={shipment.id}>
                  <TD className="font-mono text-[0.75rem] font-medium">{shipment.reference}</TD>
                  <TD className="text-silver-600">{shipment.supplier?.name ?? "—"}</TD>
                  <TD className="text-silver-600">
                    {shipment.originCountry} → {shipment.destinationCity ?? shipment.destinationPort ?? "Cuba"}
                  </TD>
                  <TD className="whitespace-nowrap text-silver-500">
                    {formatDate(shipment.etd)} / {formatDate(shipment.eta)}
                  </TD>
                  <TD className="text-right">{shipment._count.documents}</TD>
                  <TD className="text-right">{shipment._count.orders}</TD>
                  <TD>
                    <Badge tone={TONE[shipment.status] ?? "neutral"}>
                      {SHIPMENT_STATUS_LABEL[shipment.status]}
                    </Badge>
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
