import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; tone: "neutral" | "success" | "warning" | "danger" }> = {
  PROSPECT: { label: "Prospecto", tone: "warning" },
  ACTIVE: { label: "Activo", tone: "success" },
  SUSPENDED: { label: "Suspendido", tone: "danger" },
  ARCHIVED: { label: "Archivado", tone: "neutral" },
};

export default async function SuppliersPage() {
  await requirePermission("suppliers:read");

  const [suppliers, inquiries] = await Promise.all([
    prisma.supplier.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true, shipments: true } } },
    }),
    prisma.supplierInquiry.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Proveedores</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Homologación documental y propuestas recibidas desde el sitio público.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div>
          {suppliers.length === 0 ? (
            <EmptyState title="Sin proveedores registrados" />
          ) : (
            <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
              <Table>
                <THead>
                  <TR>
                    <TH>Código</TH>
                    <TH>Proveedor</TH>
                    <TH>País</TH>
                    <TH className="text-right">Productos</TH>
                    <TH className="text-right">Envíos</TH>
                    <TH>Estado</TH>
                  </TR>
                </THead>
                <TBody>
                  {suppliers.map((supplier) => (
                    <TR key={supplier.id}>
                      <TD className="font-mono text-[0.6875rem] text-silver-500">{supplier.code}</TD>
                      <TD>
                        <p className="font-medium text-navy-900">{supplier.name}</p>
                        <p className="text-[0.6875rem] text-silver-500">
                          {supplier.productSummary ?? "Sin resumen"}
                        </p>
                      </TD>
                      <TD className="text-silver-600">{supplier.country}</TD>
                      <TD className="text-right">{supplier._count.products}</TD>
                      <TD className="text-right">{supplier._count.shipments}</TD>
                      <TD>
                        <Badge tone={STATUS[supplier.status]?.tone ?? "neutral"}>
                          {STATUS[supplier.status]?.label ?? supplier.status}
                        </Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </div>

        <Card>
          <CardHeader title="Propuestas recibidas" description="Formulario público de proveedores" />
          <CardBody className="space-y-3">
            {inquiries.length === 0 ? (
              <p className="py-4 text-center text-[0.8125rem] text-silver-500">
                Sin propuestas todavía.
              </p>
            ) : (
              inquiries.map((inquiry) => (
                <div key={inquiry.id} className="rounded-md border border-silver-200 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[0.8125rem] font-medium text-navy-900">{inquiry.companyName}</p>
                    <Badge tone="brand">{inquiry.status}</Badge>
                  </div>
                  <p className="mt-0.5 text-[0.6875rem] text-silver-500">
                    {inquiry.country} · {inquiry.contactName} · {formatDate(inquiry.createdAt)}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-[0.75rem] text-silver-600">{inquiry.message}</p>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
