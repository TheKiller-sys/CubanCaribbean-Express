"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { saveProductAction, type ActionState } from "@/app/admin/actions";
import type { ProductFormValues } from "@/lib/catalog-form";

const initial: ActionState = { ok: false };

export function ProductForm({
  categories,
  brands,
  product,
}: {
  categories: { id: string; name: string; division: string }[];
  brands: { id: string; name: string }[];
  product?: ProductFormValues;
}) {
  const [state, formAction, pending] = useActionState(saveProductAction, initial);

  return (
    <form action={formAction} className="h-fit rounded-xl border border-silver-200 bg-white">
      <div className="border-b border-silver-200 px-5 py-4">
        <h2 className="text-[0.9375rem] font-semibold text-navy-900">
          {product ? "Editar producto" : "Nuevo producto"}
        </h2>
        <p className="mt-0.5 text-[0.75rem] text-silver-600">
          Los campos técnicos alimentan la ficha pública.
        </p>
      </div>

      <div className="space-y-3 px-5 py-4">
        {product && <input type="hidden" name="id" value={product.id} />}

        <Field label="Nombre" htmlFor="name" required>
          <Input id="name" name="name" defaultValue={product?.name} required />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="SKU" htmlFor="sku" required>
            <Input id="sku" name="sku" defaultValue={product?.sku} required />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Vacío = se genera.">
            <Input id="slug" name="slug" defaultValue={product?.slug} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="División" htmlFor="division" required>
            <Input 
              id="division" 
              name="division" 
              defaultValue={product?.division ?? "APPLIANCE"} 
              list="product-division-options" 
              placeholder="Ej. APPLIANCE, FOOD, MUEBLES..."
            />
            <datalist id="product-division-options">
              <option value="APPLIANCE">Electrodomésticos</option>
              <option value="FOOD">Alimentos</option>
              <option value="MUEBLES">Muebles</option>
              <option value="ROPA">Ropa</option>
            </datalist>
          </Field>
          <Field label="Categoría" htmlFor="categoryId" required>
            <Select id="categoryId" name="categoryId" defaultValue={product?.categoryId}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Marca" htmlFor="brandId">
          <Select id="brandId" name="brandId" defaultValue={product?.brandId ?? ""}>
            <option value="">Sin marca</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Modelo" htmlFor="model">
          <Input id="model" name="model" defaultValue={product?.model} />
        </Field>

        <Field label="Descripción corta" htmlFor="shortDescription" required>
          <Input id="shortDescription" name="shortDescription" defaultValue={product?.shortDescription} required />
        </Field>

        <Field label="Descripción completa" htmlFor="description" required>
          <Textarea id="description" name="description" rows={4} defaultValue={product?.description} required />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio (USD)" htmlFor="price" hint="Vacío si es bajo cotización.">
            <Input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={product?.priceCents ? (product.priceCents / 100).toFixed(2) : ""}
            />
          </Field>
          <Field label="Disponibilidad" htmlFor="availability">
            <Select id="availability" name="availability" defaultValue={product?.availability ?? "ON_ORDER"}>
              <option value="IN_STOCK">Disponible</option>
              <option value="LOW_STOCK">Stock bajo</option>
              <option value="IN_TRANSIT">En tránsito</option>
              <option value="ON_ORDER">Bajo pedido</option>
              <option value="DISCONTINUED">Descontinuado</option>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Voltaje" htmlFor="voltage" hint="Ej. 220V">
            <Input id="voltage" name="voltage" defaultValue={product?.voltage} />
          </Field>
          <Field label="Frecuencia" htmlFor="frequency" hint="Ej. 60 Hz">
            <Input id="frequency" name="frequency" defaultValue={product?.frequency} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Garantía (meses)" htmlFor="warrantyMonths">
            <Input id="warrantyMonths" name="warrantyMonths" type="number" min="0" defaultValue={product?.warrantyMonths ?? ""} />
          </Field>
          <Field label="País de origen" htmlFor="originCountry">
            <Input id="originCountry" name="originCountry" defaultValue={product?.originCountry} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Almacenamiento" htmlFor="storageConditions" hint="Ej. 2-8 °C">
            <Input id="storageConditions" name="storageConditions" defaultValue={product?.storageConditions} />
          </Field>
          <Field label="Vida útil (días)" htmlFor="shelfLifeDays">
            <Input id="shelfLifeDays" name="shelfLifeDays" type="number" min="0" defaultValue={product?.shelfLifeDays ?? ""} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Peso neto (g)" htmlFor="netWeightGrams">
            <Input id="netWeightGrams" name="netWeightGrams" type="number" min="0" defaultValue={product?.netWeightGrams ?? ""} />
          </Field>
          <Field label="Unidades/caja" htmlFor="unitsPerCase">
            <Input id="unitsPerCase" name="unitsPerCase" type="number" min="0" defaultValue={product?.unitsPerCase ?? ""} />
          </Field>
        </div>

        <div className="space-y-2 pt-1">
          <Checkbox name="isQuoteOnly" label="Solo bajo cotización" defaultChecked={product?.isQuoteOnly ?? true} />
          <Checkbox name="isFeatured" label="Destacar en el sitio" defaultChecked={product?.isFeatured ?? false} />
          <Checkbox name="isActive" label="Activo (visible en catálogo)" defaultChecked={product?.isActive ?? true} />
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

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Guardando…" : product ? "Guardar cambios" : "Crear producto"}
        </Button>
      </div>
    </form>
  );
}
