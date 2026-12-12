import Link from "next/link";
import { ArrowUpRight, Boxes, FileText, Package, TrendingUp, Truck, Users } from "lucide-react";

import { Stat } from "@/components/ui/empty-state";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { QUOTATION_STATUS_LABEL, QUOTATION_STATUS_TONE } from "@/lib/constants";
import { getDashboardMetrics, getPipeline, getQuotationsByWeek } from "@/lib/services/dashboard";
import { getStockAlerts } from "@/lib/services/inventory";
import { formatMoney, formatNumber, relativeTime } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requirePermission("dashboard:view");

  const [metrics, pipeline, weekly, alerts] = await Promise.all([
    getDashboardMetrics(),
    getPipeline(),
    getQuotationsByWeek(),
    getStockAlerts(),
  ]);

  const maxWeekly = Math.max(...weekly.map((w) => w.count), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-navy-900">Dashboard comercial</h1>
          <p className="mt-1 text-[0.8125rem] text-silver-600">
            Datos en tiempo real desde la base de datos. Sin métricas simuladas.
          </p>
        </div>
        <Link
          href="/admin/cotizaciones"
          className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-3.5 py-2 text-[0.8125rem] font-medium text-white hover:bg-navy-800"
        >
          Ver cotizaciones <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Productos activos"
          value={formatNumber(metrics.activeProducts)}
          hint={`${metrics.lowStockCount} con stock bajo`}
          icon={<Package className="h-4 w-4" />}
        />
        <Stat
          label="Unidades en stock"
          value={formatNumber(metrics.stockOnHand)}
          hint={`${metrics.stockReserved} reservadas`}
          icon={<Boxes className="h-4 w-4" />}
        />
        <Stat
          label="Cotizaciones pendientes"
          value={formatNumber(metrics.pendingQuotations)}
          trend={{ value: `${metrics.growth >= 0 ? "+" : ""}${metrics.growth}%`, positive: metrics.growth >= 0 }}
          hint="vs. mes anterior"
          icon={<FileText className="h-4 w-4" />}
        />
        <Stat
          label="Tasa de conversión"
          value={`${metrics.conversionRate}%`}
          hint="cotizaciones → pedidos"
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Clientes activos" value={formatNumber(metrics.activeCustomers)} hint={`${metrics.newLeads} nuevos este mes`} icon={<Users className="h-4 w-4" />} />
        <Stat label="Pedidos confirmados" value={formatNumber(metrics.confirmedOrders)} icon={<FileText className="h-4 w-4" />} />
        <Stat label="Envíos en curso" value={formatNumber(metrics.shipmentsInProgress)} icon={<Truck className="h-4 w-4" />} />
        <Stat label="Cotizaciones del mes" value={formatNumber(metrics.monthQuotations)} icon={<FileText className="h-4 w-4" />} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Actividad reciente"
            description="Eventos de auditoría registrados por el sistema"
            action={
              <Link href="/admin/auditoria" className="text-[0.75rem] font-medium text-electric-700">
                Ver todo
              </Link>
            }
          />
          {metrics.recentActivity.length === 0 ? (
            <CardBody>
              <p className="py-6 text-center text-[0.8125rem] text-silver-500">Sin actividad registrada.</p>
            </CardBody>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Acción</TH>
                  <TH>Entidad</TH>
                  <TH>Usuario</TH>
                  <TH>Cuándo</TH>
                </TR>
              </THead>
              <TBody>
                {metrics.recentActivity.map((log) => (
                  <TR key={log.id}>
                    <TD className="font-medium">{log.action}</TD>
                    <TD className="text-silver-600">{log.entity}</TD>
                    <TD className="text-silver-600">{log.user?.name ?? log.actorEmail ?? "sistema"}</TD>
                    <TD className="text-silver-500">{relativeTime(log.createdAt)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title="Embudo comercial" description="Cotizaciones por estado" />
          <CardBody className="space-y-2.5">
            {pipeline.length === 0 ? (
              <p className="py-4 text-center text-[0.8125rem] text-silver-500">Sin datos.</p>
            ) : (
              pipeline.map((row) => (
                <div key={row.status} className="flex items-center justify-between gap-3">
                  <Badge tone={QUOTATION_STATUS_TONE[row.status]}>{QUOTATION_STATUS_LABEL[row.status]}</Badge>
                  <div className="text-right">
                    <p className="text-[0.8125rem] font-semibold text-navy-900">{row.count}</p>
                    <p className="text-[0.6875rem] text-silver-500">
                      {formatMoney(row.amountCents, "USD")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title="Solicitudes por semana" description="Últimas 8 semanas" />
          <CardBody>
            <div className="flex h-32 items-end gap-2">
              {weekly.map((bucket) => (
                <div key={bucket.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className="w-full rounded-t bg-electric-500/80"
                    style={{ height: `${Math.max((bucket.count / maxWeekly) * 100, 4)}%` }}
                    title={`${bucket.count} solicitudes`}
                  />
                  <span className="text-[0.5625rem] text-silver-500">{bucket.label}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Productos más solicitados" description="Por unidades cotizadas" />
          <CardBody className="space-y-2.5">
            {metrics.topRequested.length === 0 ? (
              <p className="py-4 text-center text-[0.8125rem] text-silver-500">Sin solicitudes aún.</p>
            ) : (
              metrics.topRequested.map((item) => (
                <div key={item.productId ?? item.name} className="flex items-center justify-between gap-3">
                  <span className="truncate text-[0.8125rem] text-navy-800">{item.name}</span>
                  <span className="shrink-0 text-[0.8125rem] font-semibold text-navy-900">{item.quantity}</span>
                </div>
              ))
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Alertas de stock" description="Reposición y vencimientos" />
          <CardBody className="space-y-3">
            {alerts.lowStock.length === 0 && alerts.expiring.length === 0 && (
              <p className="py-4 text-center text-[0.8125rem] text-silver-500">Sin alertas.</p>
            )}
            {alerts.lowStock.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3">
                <span className="truncate text-[0.8125rem] text-navy-800">{item.product.name}</span>
                <Badge tone="warning">{item.onHand - item.reserved} u.</Badge>
              </div>
            ))}
            {alerts.expiring.slice(0, 3).map((lot) => (
              <div key={lot.id} className="flex items-center justify-between gap-3">
                <span className="truncate text-[0.8125rem] text-navy-800">
                  {lot.product.name} · lote {lot.code}
                </span>
                <Badge tone="danger">
                  {new Date(lot.expiresAt ?? Date.now()).toLocaleDateString("es-ES")}
                </Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
