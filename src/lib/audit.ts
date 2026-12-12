import { db, schema } from "@/lib/db";

export type AuditInput = {
  userId?: string | null; actorEmail?: string | null; action: string; entity: string;
  entityId?: string | null; metadata?: Record<string, unknown>; ip?: string | null; userAgent?: string | null;
};

export async function audit(input: AuditInput) {
  try {
    await db.insert(schema.auditLogs).values({
      userId: input.userId ?? null, actorEmail: input.actorEmail ?? null,
      action: input.action, entity: input.entity, entityId: input.entityId ?? null,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      ip: input.ip ?? null, userAgent: input.userAgent ?? null,
    });
  } catch (e) { console.error("[audit] fallo", e); }
}

export async function notifyAdmins(params: { title: string; body?: string; href?: string; level?: "INFO" | "WARNING" | "CRITICAL" }) {
  try {
    await db.insert(schema.notifications).values({
      audience: "ADMIN", title: params.title, body: params.body,
      href: params.href, level: params.level ?? "INFO",
    });
  } catch (e) { console.error("[notify] fallo", e); }
}
