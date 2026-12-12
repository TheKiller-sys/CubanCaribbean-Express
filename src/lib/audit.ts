import "server-only";

import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export type AuditInput = {
  userId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
  userAgent?: string | null;
};

/** Registro de auditoría append-only. Nunca debe romper la operación de negocio. */
export async function audit(input: AuditInput) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        metadata: input.metadata,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  } catch (error) {
    console.error("[audit] fallo al registrar evento", error);
  }
}

export async function notifyAdmins(params: {
  title: string;
  body?: string;
  href?: string;
  level?: "INFO" | "WARNING" | "CRITICAL";
}) {
  try {
    await prisma.notification.create({
      data: {
        audience: "ADMIN",
        title: params.title,
        body: params.body,
        href: params.href,
        level: params.level ?? "INFO",
      },
    });
  } catch (error) {
    console.error("[notify] fallo al crear notificación", error);
  }
}
