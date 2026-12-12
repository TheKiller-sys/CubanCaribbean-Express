"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";

export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h2 className="mt-4 font-display text-xl font-semibold text-navy-900">Mensaje enviado</h2>
        <p className="mt-2 text-[0.875rem] leading-relaxed text-silver-700">
          Registramos tu consulta. El equipo comercial responde en horario laboral.
        </p>
        <Button variant="secondary" className="mt-6" onClick={() => setDone(false)}>
          Enviar otro mensaje
        </Button>
      </div>
    );
  }

  function onSubmit(formData: FormData) {
    setErrors({});
    setMessage(null);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? "") || undefined,
      company: String(formData.get("company") ?? "") || undefined,
      subject: String(formData.get("subject") ?? ""),
      message: String(formData.get("message") ?? ""),
      consent: formData.get("consent") === "on",
    };

    startTransition(async () => {
      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) {
          setErrors(data.errors ?? {});
          setMessage(data.message ?? "No pudimos enviar el mensaje.");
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
      <h2 className="text-[0.9375rem] font-semibold text-navy-900">Formulario de contacto</h2>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="name" required error={errors.name}>
          <Input id="name" name="name" autoComplete="name" required />
        </Field>
        <Field label="Correo electrónico" htmlFor="email" required error={errors.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Teléfono" htmlFor="phone" error={errors.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
        <Field label="Empresa" htmlFor="company" error={errors.company}>
          <Input id="company" name="company" autoComplete="organization" />
        </Field>
        <Field label="Asunto" htmlFor="subject" required error={errors.subject} className="sm:col-span-2">
          <Input id="subject" name="subject" required />
        </Field>
        <Field label="Mensaje" htmlFor="message" required error={errors.message} className="sm:col-span-2">
          <Textarea id="message" name="message" rows={6} required />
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
              </a>
              .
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

      <Button type="submit" size="lg" className="mt-6" disabled={pending}>
        {pending ? "Enviando…" : "Enviar mensaje"}
      </Button>
    </form>
  );
}
