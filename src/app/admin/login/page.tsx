export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { LoginForm } from "@/components/admin/login-form";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Acceso administrativo",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  const jar = await cookies();
  const hasStaleSession = Boolean(jar.get(SESSION_COOKIE)?.value);

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-12">
      <div className="absolute inset-0 bg-grid-fine bg-grid opacity-30" aria-hidden />
      <div className="relative w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br from-electric-500 to-cyan-500">
            <span className="font-display text-base font-bold text-white">C</span>
          </span>
          <span>
            <span className="block text-[0.9375rem] font-semibold text-white">CubanCaribbean</span>
            <span className="block text-[0.625rem] uppercase tracking-[0.24em] text-cyan-300/80">
              Express
            </span>
          </span>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 shadow-xl backdrop-blur">
          <div className="flex items-center gap-2 text-cyan-300">
            <ShieldCheck className="h-4 w-4" />
            <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em]">
              Acceso restringido
            </span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-semibold text-white">Panel administrativo</h1>
          <p className="mt-1.5 text-[0.8125rem] text-silver-400">
            Autenticación con contraseña protegida mediante Argon2id.
          </p>

          {hasStaleSession && (
            <p className="mt-4 rounded-md border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-[0.75rem] text-amber-200">
              La sesión anterior expiró. Vuelve a iniciar sesión.
            </p>
          )}

          <LoginForm />

          <p className="mt-6 border-t border-white/10 pt-4 text-[0.6875rem] leading-relaxed text-silver-500">
            Todos los intentos quedan registrados en el log de auditoría con IP y agente de usuario.
            Tras 5 fallos la cuenta se bloquea 15 minutos.
          </p>
        </div>

        <p className="mt-6 text-center text-[0.75rem] text-silver-500">
          <Link href="/" className="hover:text-white">
            ← Volver al sitio público
          </Link>
        </p>
      </div>
    </div>
  );
}
