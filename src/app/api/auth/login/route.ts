import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { consume, reset } from "@/lib/rate-limit";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, SESSION_COOKIE } from "@/lib/auth/session";
import { audit } from "@/lib/audit";
import { loginSchema } from "@/lib/validation/schemas";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FAILED = 5, LOCK_MIN = 15;

export async function POST(request: Request) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = consume(`login:${ip}`, env.rateLimit.loginPer15Min, 900_000);
  if (!limit.ok) return NextResponse.json({ message: "Demasiados intentos." }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Cuerpo inválido." }, { status: 400 }); }
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Credenciales inválidas." }, { status: 422 });
  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, parsed.data.email)).limit(1);
  const invalid = NextResponse.json({ message: "Credenciales inválidas." }, { status: 401 });
  if (!u || !u.isActive) return invalid;
  if (u.lockedUntil && new Date(u.lockedUntil) > new Date()) return NextResponse.json({ message: "Cuenta bloqueada temporalmente." }, { status: 423 });
  const ok = await verifyPassword(u.passwordHash, parsed.data.password);
  if (!ok) {
    const failed = u.failedLogins + 1;
    await db.update(schema.users).set({ failedLogins: failed, ...(failed >= MAX_FAILED ? { lockedUntil: new Date(Date.now() + LOCK_MIN * 60_000) } : {}) }).where(eq(schema.users.id, u.id));
    await audit({ action: "auth.login_failed", entity: "User", entityId: u.id, metadata: { failed }, ip: ip === "unknown" ? null : ip });
    return invalid;
  }
  await db.update(schema.users).set({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(schema.users.id, u.id));
  await createSession(u.id, { ip: ip === "unknown" ? null : ip, userAgent: h.get("user-agent")?.slice(0, 255) ?? null });
  await audit({ userId: u.id, actorEmail: u.email, action: "auth.login", entity: "User", entityId: u.id, ip: ip === "unknown" ? null : ip });
  reset(`login:${ip}`);
  return NextResponse.json({ user: { id: u.id, name: u.name, role: u.role } });
}

export async function DELETE() {
  const jar = await cookies();
  const had = Boolean(jar.get(SESSION_COOKIE)?.value);
  await destroySession();
  await audit({ action: "auth.logout", entity: "Session", metadata: { had } });
  return NextResponse.json({ ok: true });
}
