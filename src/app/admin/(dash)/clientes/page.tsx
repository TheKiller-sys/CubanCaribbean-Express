import { desc } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { db, schema } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; tone: "neutral" | "success" | "warning" | "danger" | "brand" }> = {
  LEAD: { label: "Lead", tone: "neutral" },
  PROSPECT: { label: "Prospecto", tone: "brand" },
  ACTIVE: { label: "Activo", tone: "success" },
  INACTIVE: { label: "Inactivo", tone: "neutral" },
  BLOCKED: { label: "Bloqueado", tone: "danger" },
};

export default async function CustomersPage() {
  await requirePermission("customers:read");
  const customers = await db.select().from(schema.customers).orderBy(desc(schema.customers.createdAt)).limit(60);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Clientes</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">Se crean automáticamente al recibir una solicitud.</p>
      </div>
      {customers.length === 0 ? <EmptyState title="Sin clientes" /> : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead><TR><TH>Código</TH><TH>Cliente</TH><TH>Tipo</TH><TH>Destino</TH><TH>Estado</TH><TH>Alta</TH></TR></THead>
            <TBody>
              {customers.map((customer) => (
                <TR key={customer.id}>
                  <TD className="font-mono text-[0.6875rem] text-silver-500">{customer.code}</TD>
                  <TD>
                    <p className="font-medium text-navy-900">{customer.companyName ?? customer.name}</p>
                    <p className="text-[0.6875rem] text-silver-500">{customer.email}</p>
                  </TD>
                  <TD className="text-silver-600">{customer.type}</TD>
                  <TD className="text-silver-600">{customer.destinationCity ?? "—"}</TD>
                  <TD><Badge tone={STATUS[customer.status]?.tone ?? "neutral"}>{STATUS[customer.status]?.label ?? customer.status}</Badge></TD>
                  <TD className="whitespace-nowrap text-silver-500">{formatDate(customer.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
