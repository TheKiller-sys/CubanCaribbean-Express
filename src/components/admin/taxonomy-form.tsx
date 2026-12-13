"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import {
  saveBrandAction,
  saveCategoryAction,
  type ActionState,
} from "@/app/admin/actions";

const initial: ActionState = { ok: false };

export type TaxonomyItem = {
  id: string;
  name: string;
  slug: string;
  division?: "APPLIANCE" | "FOOD";
  country?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  sortOrder?: number;
  isActive: boolean;
};

export function TaxonomyForm({
  kind,
  item,
}: {
  kind: "category" | "brand";
  item?: TaxonomyItem;
}) {
  const action = kind === "category" ? saveCategoryAction : saveBrandAction;
  const [state, formAction, pending] = useActionState(action, initial);
  const base = kind === "category" ? "/admin/categorias" : "/admin/marcas";

  return (
    <form action={formAction} className="h-fit rounded-xl border border-silver-200 bg-white">
      <div className="border-b border-silver-200 px-5 py-4">
        <h2 className="text-[0.9375rem] font-semibold text-navy-900">
          {item ? "Editar" : "Nueva"} {kind === "category" ? "categoría" : "marca"}
        </h2>
        <p className="mt-0.5 text-[0.75rem] text-silver-600">
          {kind === "category"
            ? "Agrupa productos por división. Se refleja en los filtros del catálogo público."
            : "Agrupa productos por fabricante. Se refleja en el catálogo y en /marcas."}
        </p>
      </div>

      <div className="space-y-3 px-5 py-4">
        {item && <input type="hidden" name="id" value={item.id} />}

        <Field label="Nombre" htmlFor="name" required>
          <Input id="name" name="name" defaultValue={item?.name} required />
        </Field>

        <Field label="Slug" htmlFor="slug" hint="Vacío = se genera desde el nombre.">
          <Input id="slug" name="slug" defaultValue={item?.slug} />
        </Field>

        {kind === "category" ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="División" htmlFor="division" required>
              <Input 
                id="division" 
                name="division" 
                defaultValue={item?.division ?? "APPLIANCE"} 
                list="division-options" 
                placeholder="Ej. APPLIANCE, FOOD, MUEBLES..." 
              />
              <datalist id="division-options">
                <option value="APPLIANCE">Electrodomésticos</option>
                <option value="FOOD">Alimentos</option>
                <option value="MUEBLES">Muebles</option>
                <option value="ROPA">Ropa</option>
              </datalist>
            </Field>
            <Field label="Orden" htmlFor="sortOrder" hint="Menor = primero.">
              <Input
                id="sortOrder"
                name="sortOrder"
                type="number"
                min="0"
                defaultValue={item?.sortOrder ?? 0}
              />
            </Field>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="País de origen" htmlFor="country">
              <Input id="country" name="country" defaultValue={item?.country ?? ""} />
            </Field>
            <Field label="Logo (URL)" htmlFor="logoUrl">
              <Input id="logoUrl" name="logoUrl" defaultValue={item?.logoUrl ?? ""} />
            </Field>
          </div>
        )}

        <Field label="Descripción" htmlFor="description">
          <Textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={item?.description ?? ""}
          />
        </Field>

        <div className="pt-1">
          <Checkbox
            name="isActive"
            label="Activa (visible en el catálogo)"
            defaultChecked={item?.isActive ?? true}
          />
        </div>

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

        <div className="flex gap-2">
          <Button type="submit" className="flex-1" disabled={pending}>
            {pending ? "Guardando…" : item ? "Guardar cambios" : "Crear"}
          </Button>
          <Link
            href={base}
            className="inline-flex h-11 items-center justify-center rounded-lg border border-silver-300 px-4 text-sm font-medium text-navy-800 hover:bg-silver-50"
          >
            Cancelar
          </Link>
        </div>
      </div>
    </form>
  );
}
