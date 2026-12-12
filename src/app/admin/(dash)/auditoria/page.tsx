import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  await requirePermission("audit:read");

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Auditoría</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Registro append-only de acciones del sistema. Últimos 100 eventos.
        </p>
      </div>

      {logs.length === 0 ? (
        <EmptyState title="Sin eventos registrados" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Fecha</TH>
                <TH>Acción</TH>
                <TH>Entidad</TH>
                <TH>ID</TH>
                <TH>Usuario</TH>
                <TH>IP</TH>
              </TR>
            </THead>
            <TBody>
              {logs.map((log) => (
                <TR key={log.id}>
                  <TD className="whitespace-nowrap text-silver-500">{formatDateTime(log.createdAt)}</TD>
                  <TD className="font-medium">{log.action}</TD>
                  <TD className="text-silver-600">{log.entity}</TD>
                  <TD className="max-w-[140px] truncate font-mono text-[0.625rem] text-silver-500">
                    {log.entityId ?? "—"}
                  </TD>
                  <TD className="text-silver-600">{log.user?.name ?? log.actorEmail ?? "sistema"}</TD>
                  <TD className="font-mono text-[0.625rem] text-silver-500">{log.ip ?? "—"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      )}
    </div>
  );
}
