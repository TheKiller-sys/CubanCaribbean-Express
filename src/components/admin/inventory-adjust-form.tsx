"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { adjustStockAction, type ActionState } from "@/app/admin/actions";

const initial: ActionState = { ok: false };

export function InventoryAdjustForm({
  warehouses,
}: {
  warehouses: { id: string; code: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState(adjustStockAction, initial);
  const [productId, setProductId] = useState("");
  const [options, setOptions] = useState<{ id: string; name: string; sku: string }[]>([]);

  async function searchProducts(term: string) {
    if (term.trim().length < 2) {
      setOptions([]);
      return;
    }
    const response = await fetch(`/api/products?q=${encodeURIComponent(term)}&perPage=8`);
    if (!response.ok) return;
    const data = await response.json();
    setOptions(data.data.map((item: { id: string; name: string; sku: string }) => item));
  }

  return (
    <form action={formAction} className="rounded-xl border border-silver-200 bg-white">
      <div className="border-b border-silver-200 px-5 py-4">
        <h2 className="text-[0.9375rem] font-semibold text-navy-900">Registrar movimiento</h2>
        <p className="mt-0.5 text-[0.75rem] text-silver-600">
          Recepción, despacho, ajuste, pérdida o reserva.
        </p>
      </div>

      <div className="space-y-3 px-5 py-4">
        <Field label="Buscar producto" htmlFor="productSearch" required>
          <Input
            id="productSearch"
            placeholder="Nombre o SKU…"
            onChange={(event) => searchProducts(event.target.value)}
            autoComplete="off"
          />
        </Field>

        <Field label="Producto seleccionado" htmlFor="productId" required>
          <Select
            id="productId"
            name="productId"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            required
          >
            <option value="">Selecciona…</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name} ({option.sku})
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Almacén" htmlFor="warehouseId" required>
          <Select id="warehouseId" name="warehouseId" required>
            {warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.code} · {warehouse.name}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo" htmlFor="type" required>
            <Select id="type" name="type" defaultValue="RECEIPT">
              <option value="RECEIPT">Recepción</option>
              <option value="ISSUE">Despacho</option>
              <option value="ADJUSTMENT">Ajuste (valor final)</option>
              <option value="LOSS">Pérdida</option>
              <option value="RESERVATION">Reserva</option>
              <option value="RELEASE">Liberar reserva</option>
            </Select>
          </Field>
          <Field label="Cantidad" htmlFor="quantity" required>
            <Input id="quantity" name="quantity" type="number" min="1" required />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Lote" htmlFor="lotCode" hint="Opcional">
            <Input id="lotCode" name="lotCode" />
          </Field>
          <Field label="Vencimiento" htmlFor="expiresAt" hint="Opcional">
            <Input id="expiresAt" name="expiresAt" type="date" />
          </Field>
        </div>

        <Field label="Notas" htmlFor="notes">
          <Textarea id="notes" name="notes" rows={2} />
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

        <Button type="submit" className="w-full" disabled={pending || !productId}>
          {pending ? "Registrando…" : "Registrar movimiento"}
        </Button>
      </div>
    </form>
  );
}
