"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { ROLE_OPTIONS } from "@/lib/constants";
import { createUserAction, type ActionState } from "@/app/admin/actions";

const initial: ActionState = { ok: false };

export function UserForm() {
  const [state, formAction, pending] = useActionState(createUserAction, initial);

  return (
    <form action={formAction} className="h-fit rounded-xl border border-silver-200 bg-white">
      <div className="border-b border-silver-200 px-5 py-4">
        <h2 className="text-[0.9375rem] font-semibold text-navy-900">Nuevo usuario</h2>
        <p className="mt-0.5 text-[0.75rem] text-silver-600">
          La contraseña se almacena con Argon2id.
        </p>
      </div>

      <div className="space-y-3 px-5 py-4">
        <Field label="Nombre completo" htmlFor="name" required>
          <Input id="name" name="name" required />
        </Field>
        <Field label="Correo" htmlFor="email" required>
          <Input id="email" name="email" type="email" required />
        </Field>
        <Field
          label="Contraseña"
          htmlFor="password"
          required
          hint="Mínimo 10 caracteres, con mayúscula, número y símbolo."
        >
          <Input id="password" name="password" type="password" minLength={10} required />
        </Field>
        <Field label="Rol" htmlFor="role" required>
          <Select id="role" name="role" defaultValue="VIEWER">
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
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
          {pending ? "Creando…" : "Crear usuario"}
        </Button>
      </div>
    </form>
  );
}
