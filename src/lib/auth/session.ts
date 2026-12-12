import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { and, eq, isNull, gt } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { can, type Permission } from "@/lib/auth/rbac";
import type { UserRole } from "@/lib/db/schema";

export const SESSION_COOKIE = "ccx_session";
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export type SessionUser = { id: string; email: string; name: string; role: UserRole };
export type Ctx = { ip: string | null; userAgent: string | null };

export async function requestContext(): Promise<Ctx> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return { ip: fwd?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null, userAgent: h.get("user-agent")?.slice(0, 255) ?? null };
}

export async function createSession(userId: string, ctx: Ctx) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + env.sessionTtlHours * 3600_000);
  await db.insert(schema.sessions).values({ tokenHash: sha256(token), userId, expiresAt, ip: ctx.ip, userAgent: ctx.userAgent });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: env.isProduction, sameSite: "lax", path: "/", expires: expiresAt });
  return { token, expiresAt };
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.update(schema.sessions).set({ revokedAt: new Date() }).where(eq(schema.sessions.tokenHash, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({
    user: { id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role, isActive: schema.users.isActive },
    session: { revokedAt: schema.sessions.revokedAt, expiresAt: schema.sessions.expiresAt },
  }).from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.tokenHash, sha256(token)), isNull(schema.sessions.revokedAt), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);
  if (!row || !row.user.isActive) return null;
  return { id: row.user.id, email: row.user.email, name: row.user.name, role: row.user.role };
});

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) throw new Error("UNAUTHORIZED");
  return u;
}

export async function requirePermission(p: Permission) {
  const u = await requireUser();
  if (!can(u.role, p)) throw new Error("FORBIDDEN");
  return u;
}

export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a), bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}
