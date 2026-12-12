import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db, schema } from "@/lib/db";
import { consume } from "@/lib/rate-limit";
import { audit, notifyAdmins } from "@/lib/audit";
import { contactSchema, formatZodError } from "@/lib/validation/schemas";
import { sendMail } from "@/lib/mailer";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = consume(`contact:${ip}`, 6, 3600_000);
  if (!limit.ok) return NextResponse.json({ message: "Demasiados mensajes." }, { status: 429 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Cuerpo inválido." }, { status: 400 }); }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Revisa los datos.", errors: formatZodError(parsed.error) }, { status: 422 });
  const d = parsed.data;
  const msg = (await db.insert(schema.contactMessages).values({
    name: d.name, email: d.email, phone: d.phone, company: d.company,
    subject: d.subject, message: d.message, sourceIp: ip === "unknown" ? null : ip,
  }).returning())[0];
  await notifyAdmins({ title: `Nuevo mensaje de ${d.name}`, body: d.subject, href: "/admin/contenido" });
  await audit({ action: "contact.create", entity: "ContactMessage", entityId: msg.id, metadata: { subject: d.subject }, ip: ip === "unknown" ? null : ip });
  await sendMail({ to: env.mail.salesInbox, subject: `[Web] ${d.subject}`, text: `${d.name} <${d.email}>\n${d.phone ?? ""}\n\n${d.message}` });
  return NextResponse.json({ id: msg.id }, { status: 201 });
}
