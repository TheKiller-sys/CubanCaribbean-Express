import { desc } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { db, schema } from "@/lib/db";
import { SHIPMENT_STATUS_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const TONE: Record<string, "brand" | "success" | "warning" | "danger" | "neutral" | "info"> = {
  PLANNED: "neutral", BOOKED: "info", IN_TRANSIT: "brand", AT_CUSTOMS: "warning",
  RECEIVED: "success", DISTRIBUTING: "info", DELIVERED: "success", INCIDENT: "danger", CANCELLED: "neutral",
};

export default async function ShipmentsPage() {
  await requirePermission("logistics:read");
  const shipments = await db.select().from(schema.shipments).orderBy(desc(schema.shipments.createdAt));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Envíos</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">Estados actualizados manualmente.</p>
      </div>
      {shipments.length === 0 ? <EmptyState title="Sin envíos" /> : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead><TR><TH>Referencia</TH><TH>Ruta</TH><TH>ETD / ETA</TH><TH>Estado</TH></TR></THead>
            <TBody>
              {shipments.map((s) => (
                <TR key={s.id}>
                  <TD className="font-mono text-[0.75rem] font-medium">{s.reference}</TD>
                  <TD className="text-silver-600">{s.originCountry} → {s.destinationCity ?? s.destinationPort ?? "Cuba"}</TD>
                  <TD className="whitespace-nowrap text-silver-500">{formatDate(s.etd)} / {formatDate(s.eta)}</TD>
                  <TD><Badge tone={TONE[s.status] ?? "neutral"}>{SHIPMENT_STATUS_LABEL[s.status]}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
