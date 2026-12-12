"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setError(null);
    const payload = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };

    startTransition(async () => {
      try {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setError(data.message ?? "No se pudo iniciar sesión.");
          return;
        }
        router.push("/admin");
        router.refresh();
      } catch {
        setError("Error de red. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <form action={onSubmit} className="mt-6 space-y-4">
      <div>
        <Label htmlFor="email" className="text-silver-300">
          Correo corporativo
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="border-white/15 bg-white/5 text-white placeholder:text-silver-500"
          placeholder="nombre@empresa.com"
        />
      </div>
      <div>
        <Label htmlFor="password" className="text-silver-300">
          Contraseña
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          className="border-white/15 bg-white/5 text-white placeholder:text-silver-500"
          placeholder="••••••••"
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-red-400/25 bg-red-500/10 px-3 py-2">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
          <p className="text-[0.75rem] text-red-200">{error}</p>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Verificando…" : "Entrar al panel"}
      </Button>
    </form>
  );
}
