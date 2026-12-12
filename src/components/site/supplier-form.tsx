"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";

export function SupplierForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h2 className="mt-4 font-display text-xl font-semibold text-navy-900">Propuesta recibida</h2>
        <p className="mt-2 text-[0.875rem] leading-relaxed text-silver-700">
          Nuestro equipo de compras revisará la información. Si el perfil encaja con una necesidad
          activa, nos pondremos en contacto por correo.
        </p>
        <Button variant="secondary" className="mt-6" onClick={() => setDone(false)}>
          Enviar otra propuesta
        </Button>
      </div>
    );
  }

  function onSubmit(formData: FormData) {
    setErrors({});
    setMessage(null);
    const payload = {
      companyName: String(formData.get("companyName") ?? ""),
      country: String(formData.get("country") ?? ""),
      contactName: String(formData.get("contactName") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? "") || undefined,
      categories: String(formData.get("categories") ?? "") || undefined,
      message: String(formData.get("message") ?? ""),
      consent: formData.get("consent") === "on",
    };

    startTransition(async () => {
      try {
        const response = await fetch("/api/suppliers/inquiry", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) {
          setErrors(data.errors ?? {});
          setMessage(data.message ?? "No pudimos registrar la propuesta.");
          return;
        }
        setDone(true);
      } catch {
        setMessage("Error de red. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <form action={onSubmit} className="rounded-xl border border-silver-200 bg-white p-6 shadow-xs">
      <h2 className="text-[0.9375rem] font-semibold text-navy-900">Propuesta de suministro</h2>
      <p className="mt-1 text-[0.8125rem] text-silver-600">
        Completa los datos de tu empresa. No compartas información confidencial en este formulario.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Empresa" htmlFor="companyName" required error={errors.companyName}>
          <Input id="companyName" name="companyName" required />
        </Field>
        <Field label="País" htmlFor="country" required error={errors.country}>
          <Input id="country" name="country" required />
        </Field>
        <Field label="Persona de contacto" htmlFor="contactName" required error={errors.contactName}>
          <Input id="contactName" name="contactName" required />
        </Field>
        <Field label="Correo corporativo" htmlFor="email" required error={errors.email}>
          <Input id="email" name="email" type="email" required />
        </Field>
        <Field label="Teléfono" htmlFor="phone" error={errors.phone} hint="Opcional.">
          <Input id="phone" name="phone" type="tel" />
        </Field>
        <Field
          label="Categorías que suministra"
          htmlFor="categories"
          error={errors.categories}
          hint="Separadas por comas."
        >
          <Input id="categories" name="categories" />
        </Field>
        <Field
          label="Descripción de la oferta"
          htmlFor="message"
          required
          error={errors.message}
          className="sm:col-span-2"
          hint="Productos, capacidad mensual, incoterm y condiciones de pago."
        >
          <Textarea id="message" name="message" rows={5} required />
        </Field>
      </div>

      <div className="mt-5">
        <Checkbox
          name="consent"
          label={
            <>
              Acepto la{" "}
              <a href="/privacidad" className="font-medium text-electric-700 underline">
                política de privacidad
              </a>{" "}
              y el tratamiento de estos datos para evaluación comercial.
            </>
          }
        />
        {errors.consent && (
          <p className="mt-1.5 text-[0.75rem] font-medium text-red-600">{errors.consent}</p>
        )}
      </div>

      {message && (
        <div className="mt-5 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="text-[0.8125rem] text-red-700">{message}</p>
        </div>
      )}

      <Button type="submit" size="lg" className="mt-6 w-full" disabled={pending}>
        {pending ? "Enviando…" : "Enviar propuesta"}
      </Button>
    </form>
  );
}
