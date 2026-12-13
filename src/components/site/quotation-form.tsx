"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { formatMoney } from "@/lib/utils";

export type SelectableProduct = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  isQuoteOnly: boolean;
  priceCents: number | null;
  category: string;
};

type Line = { productId: string; quantity: number };

export function QuotationForm({
  products,
  presetProductId,
}: {
  products: SelectableProduct[];
  presetProductId?: string;
}) {
  const initial = presetProductId ? [{ productId: presetProductId, quantity: 1 }] : [];
  const [lines, setLines] = useState<Line[]>(initial);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ reference: string } | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selected = new Set(lines.map((l) => l.productId));
    return products
      .filter((p) => !selected.has(p.id))
      .filter((p) =>
        q.length === 0
          ? true
          : p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [products, search, lines]);

  function addLine(productId: string) {
    setLines((prev) => [...prev, { productId, quantity: 1 }]);
    setSearch("");
    setErrors({});
  }

  function removeLine(productId: string) {
    setLines((prev) => prev.filter((l) => l.productId !== productId));
  }

  function setQty(productId: string, quantity: number) {
    setLines((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, quantity: Math.max(1, quantity) } : l)),
    );
  }

  function onSubmit(formData: FormData) {
    setServerError(null);
    const payload = {
      customerName: String(formData.get("customerName") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? "") || undefined,
      customerType: String(formData.get("customerType") ?? "COMPANY"),
      companyName: String(formData.get("companyName") ?? "") || undefined,
      destination: String(formData.get("destination") ?? ""),
      comments: String(formData.get("comments") ?? "") || undefined,
      consent: formData.get("consent") === "on",
      items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
    };

    startTransition(async () => {
      try {
        const response = await fetch("/api/quotations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json();

        if (!response.ok) {
          setErrors(data.errors ?? {});
          setServerError(data.message ?? "No pudimos registrar la solicitud.");
          return;
        }

        setResult({ reference: data.reference });
        setLines([]);
      } catch {
        setServerError("Error de red. Verifica tu conexión e inténtalo de nuevo.");
      }
    });
  }

  if (result) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h2 className="mt-4 font-display text-xl font-semibold text-navy-900">
          Solicitud registrada
        </h2>
        <p className="mt-2 text-[0.9375rem] text-silver-700">
          Tu referencia es{" "}
          <span className="font-mono font-semibold text-navy-900">{result.reference}</span>.
        </p>
        <p className="mx-auto mt-3 max-w-md text-[0.8125rem] leading-relaxed text-silver-600">
          El equipo comercial revisará disponibilidad y condiciones. La cotización formal se envía por
          correo con validez y términos definidos.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button type="button" variant="secondary" onClick={() => setResult(null)}>
            Enviar otra solicitud
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={onSubmit} className="space-y-8">
      {/* Líneas */}
      <div className="rounded-xl border border-silver-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[0.9375rem] font-semibold text-navy-900">
            Productos solicitados
            <span className="ml-2 text-[0.75rem] font-normal text-silver-500">
              {lines.length} línea{lines.length === 1 ? "" : "s"}
            </span>
          </h2>
        </div>

        {(errors.items || Object.keys(errors).some((k) => k.startsWith("items."))) && (
          <p className="mt-2 text-[0.75rem] font-medium text-red-600">
            {errors.items ?? Object.entries(errors).find(([k]) => k.startsWith("items."))?.[1]}
          </p>
        )}

        {lines.length > 0 && (
          <ul className="mt-4 divide-y divide-silver-100 border-y border-silver-100">
            {lines.map((line) => {
              const product = byId.get(line.productId);
              if (!product) return null;
              return (
                <li key={line.productId} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.875rem] font-medium text-navy-900">{product.name}</p>
                    <p className="text-[0.75rem] text-silver-500">
                      {product.sku} · {product.category} ·{" "}
                      {product.isQuoteOnly ? "bajo cotización" : formatMoney(product.priceCents)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-[0.75rem] text-silver-500" htmlFor={`qty-${line.productId}`}>
                      Cant.
                    </label>
                    <input
                      id={`qty-${line.productId}`}
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(event) => setQty(line.productId, Number(event.target.value))}
                      className="h-9 w-20 rounded-md border border-silver-300 px-2 text-center text-[0.8125rem]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.productId)}
                    aria-label={`Quitar ${product.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-silver-300 text-silver-500 transition-colors hover:border-red-300 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4">
          <label htmlFor="product-search" className="mb-1.5 block text-[0.8125rem] font-medium text-navy-800">
            Añadir producto
          </label>
          <Input
            id="product-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre, SKU o categoría…"
            autoComplete="off"
          />
          {search.length > 0 && (
            <ul className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-silver-200 bg-white shadow-sm">
              {filtered.length === 0 ? (
                <li className="px-3 py-3 text-[0.8125rem] text-silver-500">
                  Sin resultados. Ajusta la búsqueda.
                </li>
              ) : (
                filtered.map((product) => (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => addLine(product.id)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-silver-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[0.8125rem] font-medium text-navy-900">
                          {product.name}
                        </span>
                        <span className="block text-[0.6875rem] text-silver-500">
                          {product.sku} · {product.category}
                        </span>
                      </span>
                      <Plus className="h-4 w-4 shrink-0 text-electric-600" />
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Datos */}
      <div className="rounded-xl border border-silver-200 bg-white p-6">
        <h2 className="text-[0.9375rem] font-semibold text-navy-900">Datos de contacto</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Nombre y apellidos" htmlFor="customerName" required error={errors.customerName}>
            <Input id="customerName" name="customerName" autoComplete="name" required />
          </Field>
          <Field label="Correo electrónico" htmlFor="email" required error={errors.email}>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Teléfono" htmlFor="phone" error={errors.phone} hint="Opcional, con código de país.">
            <Input id="phone" name="phone" type="tel" autoComplete="tel" />
          </Field>
          <Field label="Tipo de cliente" htmlFor="customerType" required error={errors.customerType}>
            <Select id="customerType" name="customerType" defaultValue="COMPANY">
              <option value="COMPANY">Empresa</option>
              <option value="DISTRIBUTOR">Distribuidor / mayorista</option>
              <option value="RETAIL">Comercio minorista</option>
              <option value="INDIVIDUAL">Persona natural</option>
            </Select>
          </Field>
          <Field label="Empresa" htmlFor="companyName" error={errors.companyName} hint="Si aplica.">
            <Input id="companyName" name="companyName" autoComplete="organization" />
          </Field>
          <Field
            label="Destino en Cuba"
            htmlFor="destination"
            required
            error={errors.destination}
            hint="Provincia o ciudad de entrega."
          >
            <Input id="destination" name="destination" required />
          </Field>
          <Field
            label="Comentarios"
            htmlFor="comments"
            error={errors.comments}
            className="sm:col-span-2"
            hint="Requisitos especiales, plazos deseados, condiciones de embalaje."
          >
            <Textarea id="comments" name="comments" rows={4} />
          </Field>
        </div>

        <div className="mt-5">
          <Checkbox
            name="consent"
            label={
              <>
                He leído y acepto la{" "}
                <a href="/privacidad" className="font-medium text-electric-700 underline">
                  política de privacidad
                </a>{" "}
                y autorizo el contacto comercial sobre esta solicitud.
              </>
            }
          />
          {errors.consent && (
            <p className="mt-1.5 text-[0.75rem] font-medium text-red-600">{errors.consent}</p>
          )}
        </div>

        {serverError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div className="text-[0.8125rem] text-red-700">
              <p>{serverError}</p>
              {Object.keys(errors).length > 0 && (
                <ul className="mt-1 list-disc pl-4 text-[0.75rem]">
                  {Object.entries(errors).slice(0, 5).map(([k, v]) => (
                    <li key={k}>{k}: {v}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" disabled={pending || lines.length === 0}>
            {pending ? "Enviando…" : "Enviar solicitud"}
          </Button>
          <p className="text-[0.75rem] text-silver-500">
            No se requiere cuenta. Recibirás una referencia de seguimiento.
          </p>
        </div>
      </div>
    </form>
  );
}
