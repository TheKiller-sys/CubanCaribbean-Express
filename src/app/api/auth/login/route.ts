import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";

import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { consume, reset } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, SESSION_COOKIE } from "@/lib/auth/session";
import { audit } from "@/lib/audit";
import { loginSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export async function POST(request: Request) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  const limit = consume(`login:${ip}`, env.rateLimit.loginPer15Min, 900_000);
  if (!limit.ok) {
    return NextResponse.json(
      { message: "Demasiados intentos. Espera unos minutos antes de reintentar." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Cuerpo inválido." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Credenciales inválidas." }, { status: 422 });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });

  // Respuesta genérica en todos los fallos para no filtrar existencia de cuentas.
  const invalid = NextResponse.json({ message: "Credenciales inválidas." }, { status: 401 });

  if (!user || !user.isActive) return invalid;
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return NextResponse.json(
      { message: "Cuenta bloqueada temporalmente por intentos fallidos." },
      { status: 423 },
    );
  }

  const ok = await verifyPassword(user.passwordHash, parsed.data.password);
  if (!ok) {
    const failed = user.failedLogins + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLogins: failed,
        ...(failed >= MAX_FAILED ? { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } : {}),
      },
    });
    await audit({
      action: "auth.login_failed",
      entity: "User",
      entityId: user.id,
      metadata: { failed, ip },
      ip: ip === "unknown" ? null : ip,
    });
    return invalid;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
  });

  await createSession(user.id, {
    ip: ip === "unknown" ? null : ip,
    userAgent: h.get("user-agent")?.slice(0, 255) ?? null,
  });

  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: "auth.login",
    entity: "User",
    entityId: user.id,
    ip: ip === "unknown" ? null : ip,
    userAgent: h.get("user-agent"),
  });

  reset(`login:${ip}`);

  return NextResponse.json({
    user: { id: user.id, name: user.name, role: user.role },
  });
}

export async function DELETE() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await destroySession();
  await audit({
    action: "auth.logout",
    entity: "Session",
    metadata: { hadToken: Boolean(token) },
  });
  return NextResponse.json({ ok: true });
}
