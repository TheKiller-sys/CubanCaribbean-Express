import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { destroySession, SESSION_COOKIE } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  await destroySession();
  const url = new URL("/admin/login", process.env.APP_URL ?? "http://localhost:3000");
  return NextResponse.redirect(url);
}

export async function POST() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await destroySession();
  return NextResponse.json({ ok: true, revoked: Boolean(token) });
}
