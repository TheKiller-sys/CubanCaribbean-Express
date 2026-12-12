"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { QUOTATION_STATUS_LABEL } from "@/lib/constants";
import { convertQuotationAction, updateQuotationAction, type ActionState } from "@/app/admin/actions";
import type { QuotationStatus } from "@/lib/db/schema";

const initial: ActionState = { ok: false };

export function QuotationEditor({
  quotationId,
  currentStatus,
  nextStatuses,
  items,
  internalNotes,
  currency,
  shippingCents,
  hasOrder,
}: {
  quotationId: string;
  currentStatus: QuotationStatus;
  nextStatuses: QuotationStatus[];
  items: { id: string; description: string; quantity: number; unitPriceCents: number }[];
  internalNotes: string;
  currency: string;
  shippingCents: number;
  hasOrder: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateQuotationAction, initial);
  const [orderState, orderAction, orderPending] = useActionState(convertQuotationAction, initial);

  return (
    <div className="space-y-5">
      <form action={formAction} className="rounded-xl border border-silver-200 bg-white">
        <div className="border-b border-silver-200 px-5 py-4">
          <h3 className="text-[0.9375rem] font-semibold text-navy-900">Gestión comercial</h3>
          <p className="mt-0.5 text-[0.8125rem] text-silver-600">
            Estado actual: {QUOTATION_STATUS_LABEL[currentStatus]}
          </p>
        </div>

        <div className="space-y-4 px-5 py-4">
          <input type="hidden" name="quotationId" value={quotationId} />

          {nextStatuses.length > 0 ? (
            <Field label="Cambiar estado" htmlFor="status" hint="Solo se permiten transiciones válidas.">
              <Select id="status" name="status" defaultValue={nextStatuses[0]}>
                {nextStatuses.map((status) => (
                  <option key={status} value={status}>
                    {QUOTATION_STATUS_LABEL[status]}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <p className="rounded-md bg-silver-50 px-3 py-2 text-[0.75rem] text-silver-600">
              Estado final: no admite más transiciones.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Impuesto (%)" htmlFor="taxPercent">
              <Input id="taxPercent" name="taxPercent" type="number" step="0.01" min="0" max="100" defaultValue="0" />
            </Field>
            <Field label={`Flete (${currency})`} htmlFor="shipping">
              <Input
                id="shipping"
                name="shipping"
                type="number"
                step="0.01"
                min="0"
                defaultValue={(shippingCents / 100).toFixed(2)}
              />
            </Field>
          </div>

          <Field label="Validez" htmlFor="validUntil" hint="Fecha límite de la oferta.">
            <Input id="validUntil" name="validUntil" type="date" />
          </Field>

          <div>
            <p className="mb-2 text-[0.8125rem] font-medium text-navy-800">Precios unitarios ({currency})</p>
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-[0.75rem] text-silver-600">
                    {item.description} × {item.quantity}
                  </span>
                  <input
                    name={`price_${item.id}`}
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={(item.unitPriceCents / 100).toFixed(2)}
                    className="h-9 w-24 rounded-md border border-silver-300 px-2 text-right text-[0.8125rem]"
                  />
                </div>
              ))}
            </div>
          </div>

          <Field label="Notas internas" htmlFor="internalNotes" hint="No se incluyen en el PDF.">
            <Textarea id="internalNotes" name="internalNotes" rows={3} defaultValue={internalNotes} />
          </Field>

          {state.message && (
            <p
              className={
                state.ok
                  ? "rounded-md bg-emerald-50 px-3 py-2 text-[0.75rem] text-emerald-700"
                  : "rounded-md bg-red-50 px-3 py-2 text-[0.75rem] text-red-700"
              }
            >
              {state.message}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </form>

      {currentStatus === "ACCEPTED" && !hasOrder && (
        <form action={orderAction} className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
          <input type="hidden" name="quotationId" value={quotationId} />
          <p className="text-[0.875rem] font-semibold text-navy-900">Convertir en pedido</p>
          <p className="mt-1 text-[0.75rem] text-silver-600">
            Crea el pedido confirmado en una transacción única y marca la cotización como convertida.
          </p>
          {orderState.message && (
            <p
              className={
                orderState.ok
                  ? "mt-3 rounded-md bg-white px-3 py-2 text-[0.75rem] text-emerald-700"
                  : "mt-3 rounded-md bg-white px-3 py-2 text-[0.75rem] text-red-700"
              }
            >
              {orderState.message}
            </p>
          )}
          <Button type="submit" variant="gold" className="mt-3 w-full" disabled={orderPending}>
            {orderPending ? "Creando pedido…" : "Crear pedido confirmado"}
          </Button>
        </form>
      )}
    </div>
  );
}
