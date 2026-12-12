import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { InventoryAdjustForm } from "@/components/admin/inventory-adjust-form";
import {
  getInventoryOverview,
  getRecentMovements,
  getStockAlerts,
  getWarehouses,
} from "@/lib/services/inventory";
import { DIVISION_LABEL } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function InventoryPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePermission("inventory:read");
  const sp = await searchParams;
  const q = Array.isArray(sp.q) ? sp.q[0] : sp.q;

  const [overview, warehouses, movements, alerts] = await Promise.all([
    getInventoryOverview({ q, perPage: 30 }),
    getWarehouses(),
    getRecentMovements(10),
    getStockAlerts(),
  ]);

  const canWrite = user.role !== "VIEWER";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Inventario</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Todo movimiento queda registrado con saldo anterior, saldo nuevo y responsable.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Stock por producto" description={`${overview.total} referencias activas`} />
            <Table>
              <THead>
                <TR>
                  <TH>Producto</TH>
                  <TH>División</TH>
                  <TH className="text-right">Físico</TH>
                  <TH className="text-right">Reservado</TH>
                  <TH className="text-right">Libre</TH>
                </TR>
              </THead>
              <TBody>
                {overview.items.map((item) => {
                  const onHand = item.inventory.reduce((s, i) => s + i.onHand, 0);
                  const reserved = item.inventory.reduce((s, i) => s + i.reserved, 0);
                  return (
                    <TR key={item.id}>
                      <TD>
                        <p className="font-medium text-navy-900">{item.name}</p>
                        <p className="font-mono text-[0.625rem] text-silver-500">{item.sku}</p>
                      </TD>
                      <TD className="text-silver-600">{DIVISION_LABEL[item.division]}</TD>
                      <TD className="text-right">{onHand}</TD>
                      <TD className="text-right text-silver-600">{reserved}</TD>
                      <TD className="text-right font-medium">
                        <span className={onHand - reserved <= 10 ? "text-amber-600" : ""}>
                          {onHand - reserved}
                        </span>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </Card>

          <Card>
            <CardHeader title="Últimos movimientos" description="Registro inmutable" />
            <Table>
              <THead>
                <TR>
                  <TH>Tipo</TH>
                  <TH>Producto</TH>
                  <TH className="text-right">Cant.</TH>
                  <TH className="text-right">Saldo</TH>
                  <TH>Usuario</TH>
                  <TH>Fecha</TH>
                </TR>
              </THead>
              <TBody>
                {movements.length === 0 ? (
                  <TR>
                    <TD className="text-silver-500">Sin movimientos registrados.</TD>
                    <TD /><TD /><TD /><TD /><TD />
                  </TR>
                ) : (
                  movements.map((movement) => (
                    <TR key={movement.id}>
                      <TD>
                        <Badge tone={movement.quantity > 0 ? "success" : "warning"}>{movement.type}</Badge>
                      </TD>
                      <TD className="max-w-[200px] truncate">{movement.product.name}</TD>
                      <TD className="text-right">{movement.quantity}</TD>
                      <TD className="text-right font-medium">
                        {movement.previousBalance} → {movement.newBalance}
                      </TD>
                      <TD className="text-silver-600">{movement.user?.name ?? "sistema"}</TD>
                      <TD className="whitespace-nowrap text-silver-500">
                        {formatDateTime(movement.createdAt)}
                      </TD>
                    </TR>
                  ))
                )}
              </TBody>
            </Table>
          </Card>
        </div>

        <div className="space-y-4">
          {canWrite && <InventoryAdjustForm warehouses={warehouses} />}

          <Card>
            <CardHeader title="Alertas" description="Reposición y vencimiento (FEFO)" />
            <CardBody className="space-y-2.5">
              {alerts.lowStock.length === 0 && alerts.expiring.length === 0 && (
                <p className="py-3 text-center text-[0.8125rem] text-silver-500">Sin alertas activas.</p>
              )}
              {alerts.lowStock.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[0.75rem] text-navy-800">{item.product.name}</span>
                  <Badge tone="warning">{item.onHand - item.reserved} u.</Badge>
                </div>
              ))}
              {alerts.expiring.slice(0, 4).map((lot) => (
                <div key={lot.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[0.75rem] text-navy-800">
                    {lot.product.name} · {lot.code}
                  </span>
                  <Badge tone="danger">
                    {lot.expiresAt ? new Date(lot.expiresAt).toLocaleDateString("es-ES") : "—"}
                  </Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
